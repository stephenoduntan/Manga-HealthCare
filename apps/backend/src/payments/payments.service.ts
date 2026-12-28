import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  Optional,
} from '@nestjs/common';
import {
  PaymentProvider,
  PaymentRecordStatus,
  PayoutCycleStatus,
  PaymentStatus,
  BookingStatus,
  BookingType,
} from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { PaystackAdapter } from '../integrations/paystack.adapter';
import { FlutterwaveAdapter } from '../integrations/flutterwave.adapter';
import { NotificationsService } from '../notifications/notifications.module';
import { InitializePaymentDto } from './dto/initialize-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import * as crypto from 'crypto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  // In-memory fallback
  private memoryPayments = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    @Optional() private paystackAdapter?: PaystackAdapter,
    @Optional() private flutterwaveAdapter?: FlutterwaveAdapter,
    @Optional() private notifications?: NotificationsService,
  ) {}

  async getActivePatientDiscountPercent(patientId?: string | null): Promise<number> {
    if (!patientId || !this.prisma.isConnected) return 0;
    try {
      const [earnedCount, redeemedCount] = await Promise.all([
        this.prisma.auditLog.count({
          where: { user_id: patientId, action: 'PATIENT_NEXT_CONSULTATION_DISCOUNT_EARNED' },
        }),
        this.prisma.auditLog.count({
          where: { user_id: patientId, action: 'PATIENT_NEXT_CONSULTATION_DISCOUNT_REDEEMED' },
        }),
      ]);
      return earnedCount > redeemedCount ? 5 : 0;
    } catch {
      return 0;
    }
  }

  async getActiveDoctorBonusPercent(doctorId?: string | null): Promise<number> {
    if (!doctorId || !this.prisma.isConnected) return 0;
    try {
      const [earnedCount, redeemedCount] = await Promise.all([
        this.prisma.auditLog.count({
          where: { user_id: doctorId, action: 'DOCTOR_NEXT_CONSULTATION_BONUS_EARNED' },
        }),
        this.prisma.auditLog.count({
          where: { user_id: doctorId, action: 'DOCTOR_NEXT_CONSULTATION_BONUS_REDEEMED' },
        }),
      ]);
      return earnedCount > redeemedCount ? 2 : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Calculates consultation fee (Standard vs. 14-day Follow-up) and commission split
   * strictly using Admin-configured platform pricing + active patient discount / doctor bonus credits.
   */
  async calculateFeeAndSplit(bookingId: string) {
    let booking: any = null;
    let doctorProfile: any = null;
    let pricingConfig = {
      general_consultation_fee: 10000,
      general_followup_fee: 5000,
      mental_health_consultation_fee: 15000,
      mental_health_followup_fee: 7500,
      platform_commission_percent: 20,
    };

    if (this.prisma.isConnected) {
      try {
        const [bookingRow, latestPricing] = await Promise.all([
          this.prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
              doctor: {
                include: { doctor_profile: true },
              },
              patient: true,
            },
          }),
          this.prisma.auditLog
            .findFirst({
              where: { action: 'PLATFORM_PRICING_CONFIG_UPDATED' },
              orderBy: { timestamp: 'desc' },
            })
            .catch(() => null),
        ]);

        booking = bookingRow;
        if (booking?.doctor?.doctor_profile) {
          doctorProfile = booking.doctor.doctor_profile;
        }
        if (latestPricing?.target_record) {
          try {
            const parsed = JSON.parse(latestPricing.target_record);
            pricingConfig = {
              general_consultation_fee:
                Number(parsed.general_consultation_fee) || pricingConfig.general_consultation_fee,
              general_followup_fee:
                parsed.general_followup_fee !== undefined
                  ? Number(parsed.general_followup_fee)
                  : pricingConfig.general_followup_fee,
              mental_health_consultation_fee:
                Number(parsed.mental_health_consultation_fee) ||
                pricingConfig.mental_health_consultation_fee,
              mental_health_followup_fee:
                parsed.mental_health_followup_fee !== undefined
                  ? Number(parsed.mental_health_followup_fee)
                  : pricingConfig.mental_health_followup_fee,
              platform_commission_percent:
                parsed.platform_commission_percent !== undefined
                  ? Number(parsed.platform_commission_percent)
                  : pricingConfig.platform_commission_percent,
            };
          } catch {
            // keep default pricing config
          }
        }
      } catch (err: any) {
        this.logger.warn(`Fee calculation fetch error: ${err?.message}`);
      }
    }

    const isFollowup = booking?.is_followup ?? false;

    if (!this.prisma.isConnected) {
      const standardFee = doctorProfile ? Number(doctorProfile.consultation_fee) : 15000.0;
      const followupFee = doctorProfile ? Number(doctorProfile.followup_fee) : 7500.0;
      const totalAmount = isFollowup ? followupFee : standardFee;
      const platformCommission = Math.round(totalAmount * 0.2 * 100) / 100;
      const doctorAccruedFee = Math.round(totalAmount * 0.8 * 100) / 100;
      return {
        booking_id: bookingId,
        doctor_id: booking?.doctor_id || null,
        patient_email: booking?.patient?.email || null,
        is_followup: isFollowup,
        total_amount: totalAmount,
        platform_commission: platformCommission,
        doctor_accrued_fee: doctorAccruedFee,
        platform_commission_percent: 20,
      };
    }

    const specialtyText = `${booking?.booking_type || ''} ${doctorProfile?.specialty || ''}`.toLowerCase();
    const isMentalHealth =
      booking?.booking_type === BookingType.THERAPY_MANDATORY_SLOT ||
      specialtyText.includes('psych') ||
      specialtyText.includes('counsel') ||
      specialtyText.includes('therapy') ||
      specialtyText.includes('mental');

    const followupAddonFee = isMentalHealth
      ? pricingConfig.mental_health_followup_fee
      : pricingConfig.general_followup_fee;
    let includeFollowupAddon = false;
    if (!isFollowup && booking?.id) {
      const addonMarker = await this.prisma.auditLog
        .findFirst({
          where: { action: 'BOOKING_FOLLOWUP_ADDON_SELECTED', target_record: `BOOKING:${booking.id}` },
        })
        .catch(() => null);
      includeFollowupAddon = Boolean(addonMarker);
    }

    const baseFee =
      (isFollowup
        ? followupAddonFee
        : isMentalHealth
        ? pricingConfig.mental_health_consultation_fee
        : pricingConfig.general_consultation_fee) + (includeFollowupAddon ? followupAddonFee : 0);

    const [patientDiscountPercent, doctorBonusPercent] = await Promise.all([
      this.getActivePatientDiscountPercent(booking?.patient_id),
      this.getActiveDoctorBonusPercent(booking?.doctor_id),
    ]);

    const totalAmount =
      patientDiscountPercent > 0
        ? Math.round(baseFee * (1 - patientDiscountPercent / 100) * 100) / 100
        : baseFee;

    const effectiveCommissionPercent = Math.max(
      0,
      pricingConfig.platform_commission_percent - doctorBonusPercent,
    );
    const commissionRate = effectiveCommissionPercent / 100;
    const platformCommissionRaw = Math.round(baseFee * commissionRate * 100) / 100;
    const doctorAccruedFee = Math.round((baseFee - platformCommissionRaw) * 100) / 100;
    const platformCommission = Math.max(
      0,
      Math.round((totalAmount - doctorAccruedFee) * 100) / 100,
    );

    return {
      booking_id: bookingId,
      patient_id: booking?.patient_id || null,
      doctor_id: booking?.doctor_id || null,
      patient_email: booking?.patient?.email || null,
      is_followup: isFollowup,
      include_followup_addon: includeFollowupAddon,
      followup_addon_fee: includeFollowupAddon ? followupAddonFee : 0,
      base_fee: baseFee,
      patient_discount_percent: patientDiscountPercent,
      doctor_bonus_percent: doctorBonusPercent,
      total_amount: totalAmount,
      platform_commission: platformCommission,
      doctor_accrued_fee: doctorAccruedFee,
      platform_commission_percent: effectiveCommissionPercent,
    };
  }

  /**
   * Initializes a Paystack or Flutterwave payment session
   */
  async initializePayment(dto: InitializePaymentDto) {
    const provider = dto.provider || PaymentProvider.PAYSTACK;
    const feeSplit = await this.calculateFeeAndSplit(dto.booking_id);

    const reference = `manga_${provider.toLowerCase()}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const paymentId = crypto.randomUUID();

    let paymentRecord: any = null;

    if (this.prisma.isConnected) {
      try {
        paymentRecord = await this.prisma.payment.create({
          data: {
            id: paymentId,
            booking_id: dto.booking_id,
            doctor_id: feeSplit.doctor_id,
            amount: feeSplit.total_amount,
            platform_commission: feeSplit.platform_commission,
            doctor_accrued_fee: feeSplit.doctor_accrued_fee,
            payout_cycle_status: PayoutCycleStatus.ACCRUED,
            provider,
            provider_reference: reference,
            status: PaymentRecordStatus.PENDING,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to persist payment record: ${err?.message}`);
      }
    }

    if (!paymentRecord) {
      paymentRecord = {
        id: paymentId,
        booking_id: dto.booking_id,
        doctor_id: feeSplit.doctor_id,
        amount: feeSplit.total_amount,
        platform_commission: feeSplit.platform_commission,
        doctor_accrued_fee: feeSplit.doctor_accrued_fee,
        payout_cycle_status: PayoutCycleStatus.ACCRUED,
        provider,
        provider_reference: reference,
        status: PaymentRecordStatus.PENDING,
        created_at: new Date(),
      };
      this.memoryPayments.set(reference, paymentRecord);
    }

    // Generate Hosted Checkout URL via Gateway Adapter
    let checkoutUrl =
      provider === PaymentProvider.PAYSTACK
        ? `https://checkout.paystack.com/${reference}`
        : `https://checkout.flutterwave.com/v3/hosted/pay/${reference}`;
    let isLiveCheckout = false;
    let psAccessCode: string | undefined;

    if (provider === PaymentProvider.PAYSTACK && this.paystackAdapter) {
      const normalizedChannel =
        dto.channel === 'TRANSFER' || dto.channel === 'BANK_TRANSFER'
          ? 'bank_transfer'
          : dto.channel === 'USSD'
          ? 'ussd'
          : 'card';
      const psInit = await this.paystackAdapter.initializeTransaction({
        email: feeSplit.patient_email || 'patient@mangahealthcare.com',
        amountNaira: feeSplit.total_amount,
        reference,
        channels: dto.channel ? [normalizedChannel] : ['card', 'bank_transfer', 'ussd'],
        callbackUrl: dto.callback_url,
        metadata: { booking_id: dto.booking_id, is_followup: dto.is_followup ?? feeSplit.is_followup },
      });
      checkoutUrl = psInit.authorization_url;
      psAccessCode = psInit.access_code;
      isLiveCheckout = Boolean(psInit.live);
    } else if (provider === PaymentProvider.FLUTTERWAVE && this.flutterwaveAdapter) {
      const flwOption =
        dto.channel === 'TRANSFER' || dto.channel === 'BANK_TRANSFER'
          ? 'banktransfer'
          : dto.channel === 'USSD'
          ? 'ussd'
          : 'card';
      const flwInit = await this.flutterwaveAdapter.initializePayment({
        email: feeSplit.patient_email || 'patient@mangahealthcare.com',
        phone: '+2348000000000',
        name: 'Manga Patient',
        amountNaira: feeSplit.total_amount,
        txRef: reference,
        paymentOptions: dto.channel ? flwOption : 'card,banktransfer,ussd',
      });
      checkoutUrl = flwInit.link;
      isLiveCheckout = Boolean(flwInit.live);
    }

    this.logger.log(
      `[PAYMENT INIT] Provider: ${provider} | Ref: ${reference} | Amount: ₦${feeSplit.total_amount} (Doctor: ₦${feeSplit.doctor_accrued_fee}, Platform: ₦${feeSplit.platform_commission}) | Live: ${isLiveCheckout}`,
    );

    return {
      success: true,
      provider,
      reference,
      live: isLiveCheckout,
      access_code: psAccessCode,
      checkout_url: checkoutUrl,
      authorization_url: checkoutUrl,
      customer_email: feeSplit.patient_email || 'patient@mangahealthcare.com',
      amount_naira: feeSplit.total_amount,
      breakdown: {
        is_followup: feeSplit.is_followup,
        gross_consultation_fee: feeSplit.total_amount,
        platform_commission_20_percent: feeSplit.platform_commission,
        doctor_accrued_fee_80_percent: feeSplit.doctor_accrued_fee,
        platform_commission_percent: feeSplit.platform_commission_percent ?? 20,
        clinician_payout_percent: 100 - (feeSplit.platform_commission_percent ?? 20),
      },
    };
  }

  /**
   * Verifies and marks payment as SUCCESS
   */
  async verifyPayment(
    dto: VerifyPaymentDto,
    requester?: { id: string; role?: string },
  ) {
    let payment: any = null;

    if (this.prisma.isConnected) {
      try {
        payment = await this.prisma.payment.findUnique({
          where: { provider_reference: dto.reference },
          include: { booking: true },
        });

        if (payment) {
          if (
            requester &&
            requester.role !== 'ADMIN' &&
            payment.booking?.patient_id &&
            payment.booking.patient_id !== requester.id
          ) {
            throw new ForbiddenException('Not authorized to verify this payment.');
          }
          if (payment.status === PaymentRecordStatus.SUCCESS) {
            return {
              success: true,
              verified: true,
              status: PaymentRecordStatus.SUCCESS,
              payment,
              booking_status: payment.booking?.status,
              message: 'Payment already verified.',
            };
          }

          if (payment.provider === PaymentProvider.PAYSTACK) {
            if (!this.paystackAdapter?.isConfigured()) {
              if (process.env.NODE_ENV === 'production') {
                throw new BadRequestException(
                  'Paystack gateway secret is not configured for live verification.',
                );
              }
            } else {
              const psCheck = await this.paystackAdapter.verifyTransaction(dto.reference);
              if (!psCheck.verified) {
                throw new BadRequestException(
                  `Paystack transaction not completed (status: ${psCheck.status}).`,
                );
              }
              const expectedKobo = Math.round(Number(payment.amount) * 100);
              if (typeof psCheck.amount_kobo === 'number' && psCheck.amount_kobo < expectedKobo) {
                throw new BadRequestException(
                  'Verified Paystack amount does not cover the consultation fee.',
                );
              }
            }
          }

          const updatedPayment = await this.prisma.payment.update({
            where: { id: payment.id },
            data: { status: PaymentRecordStatus.SUCCESS },
          });

          const nextBookingStatus =
            payment.booking.booking_type === BookingType.INSTANT_QUEUE
              ? BookingStatus.IN_QUEUE
              : payment.booking.status === BookingStatus.PENDING
              ? BookingStatus.CONFIRMED
              : payment.booking.status;

          // Update booking payment status & promote to IN_QUEUE / CONFIRMED
          const updatedBooking = await this.prisma.booking.update({
            where: { id: payment.booking_id },
            data: {
              payment_status: PaymentStatus.PAID,
              status: nextBookingStatus,
            },
            include: { patient: true },
          });

          // Redeem any active next-consultation credits applied to this payment
          const baseSplit = await this.calculateFeeAndSplit(payment.booking_id).catch(() => null);
          if (
            updatedBooking.patient_id &&
            baseSplit?.patient_discount_percent &&
            Number(payment.amount) < Number(baseSplit.base_fee)
          ) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: updatedBooking.patient_id,
                  action: 'PATIENT_NEXT_CONSULTATION_DISCOUNT_REDEEMED',
                  target_record: JSON.stringify({
                    booking_id: updatedBooking.id,
                    discount_percent: 5,
                  }),
                },
              })
              .catch(() => undefined);
          }
          if (updatedBooking.patient_id && (baseSplit as any)?.include_followup_addon) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: updatedBooking.patient_id,
                  action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_EARNED',
                  target_record: JSON.stringify({ booking_id: updatedBooking.id }),
                },
              })
              .catch(() => undefined);
          }
          if (updatedBooking.patient_id && updatedBooking.is_followup) {
            const [earned, redeemed] = await Promise.all([
              this.prisma.auditLog.count({ where: { user_id: updatedBooking.patient_id, action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_EARNED' } }),
              this.prisma.auditLog.count({ where: { user_id: updatedBooking.patient_id, action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_REDEEMED' } }),
            ]).catch(() => [0, 0]);
            if (earned > redeemed) {
              await this.prisma.auditLog
                .create({
                  data: {
                    user_id: updatedBooking.patient_id,
                    action: 'PATIENT_FOLLOWUP_ADDON_CREDIT_REDEEMED',
                    target_record: JSON.stringify({ booking_id: updatedBooking.id }),
                  },
                })
                .catch(() => undefined);
            }
          }
          if (
            payment.doctor_id &&
            baseSplit?.doctor_bonus_percent &&
            baseSplit.doctor_bonus_percent > 0
          ) {
            await this.prisma.auditLog
              .create({
                data: {
                  user_id: payment.doctor_id,
                  action: 'DOCTOR_NEXT_CONSULTATION_BONUS_REDEEMED',
                  target_record: JSON.stringify({
                    booking_id: updatedBooking.id,
                    bonus_percent: 2,
                  }),
                },
              })
              .catch(() => undefined);
          }

          await this.notifications?.notifyBookingConfirmed({
            phone: updatedBooking.patient?.phone,
            email: updatedBooking.patient?.email,
            fcmToken: updatedBooking.patient?.fcm_token,
            bookingId: updatedBooking.id,
            mode: String(updatedBooking.booking_type),
          });

          return {
            success: true,
            verified: true,
            status: PaymentRecordStatus.SUCCESS,
            payment: updatedPayment,
            booking_status: nextBookingStatus,
            message: 'Payment verified successfully. Consultation confirmed.',
          };
        }
      } catch (err: any) {
        if (err instanceof BadRequestException) throw err;
        this.logger.warn(`Prisma verifyPayment error: ${err?.message}`);
      }
    }

    // Memory fallback
    const mem = this.memoryPayments.get(dto.reference);
    if (mem) {
      mem.status = PaymentRecordStatus.SUCCESS;
      return {
        success: true,
        status: PaymentRecordStatus.SUCCESS,
        payment: mem,
        message: 'Payment verified successfully. Consultation confirmed.',
      };
    }

    throw new NotFoundException(`Payment reference ${dto.reference} not found`);
  }

  /**
   * Webhook handler for Paystack and Flutterwave notifications
   */
  async handleWebhook(body: any, signature?: string) {
    const eventName = String(body?.event || body?.['event.type'] || '').toLowerCase();
    this.logger.log(`[PAYMENT WEBHOOK] Received webhook event: ${eventName || 'Generic'}`);

    if (
      eventName &&
      eventName !== 'charge.success' &&
      eventName !== 'charge.completed' &&
      eventName !== 'payment.success'
    ) {
      return { status: 'IGNORED', event: eventName };
    }

    const reference =
      body?.data?.reference ||
      body?.data?.tx_ref ||
      body?.reference ||
      body?.tx_ref;

    if (!reference) {
      return { status: 'IGNORED', message: 'No reference detected in webhook' };
    }

    // Verify payment with extracted reference
    try {
      const result = await this.verifyPayment({ reference });
      return { status: 'PROCESSED', result };
    } catch {
      return { status: 'NOT_FOUND', reference };
    }
  }

  async applyDoctorBonusOnInstantClaim(bookingId: string, doctorId: string) {
    if (!this.prisma.isConnected || !bookingId || !doctorId) return;
    try {
      const [bonusPercent, paidPayment] = await Promise.all([
        this.getActiveDoctorBonusPercent(doctorId),
        this.prisma.payment.findFirst({
          where: { booking_id: bookingId, status: PaymentRecordStatus.SUCCESS },
        }),
      ]);
      if (!paidPayment) return;

      const grossAmount = Number(paidPayment.amount || 0);
      const currentComm = Number(paidPayment.platform_commission || 0);
      if (bonusPercent > 0 && grossAmount > 0) {
        const currentCommRate = (currentComm / grossAmount) * 100;
        const nextCommRate = Math.max(0, currentCommRate - bonusPercent);
        const nextCommission = Math.round(grossAmount * (nextCommRate / 100) * 100) / 100;
        const nextAccrued = Math.round((grossAmount - nextCommission) * 100) / 100;

        await this.prisma.payment.update({
          where: { id: paidPayment.id },
          data: {
            doctor_id: doctorId,
            platform_commission: nextCommission,
            doctor_accrued_fee: nextAccrued,
          },
        });
        await this.prisma.auditLog.create({
          data: {
            user_id: doctorId,
            action: 'DOCTOR_NEXT_CONSULTATION_BONUS_REDEEMED',
            target_record: JSON.stringify({ booking_id: bookingId, bonus_percent: bonusPercent }),
          },
        });
      } else if (!paidPayment.doctor_id) {
        await this.prisma.payment.update({
          where: { id: paidPayment.id },
          data: { doctor_id: doctorId },
        });
      }
    } catch (err: any) {
      this.logger.warn(`Instant claim doctor bonus hook error: ${err?.message}`);
    }
  }

  /**
   * Biweekly Doctor Ledger: Calculates accrued earnings, penalties deducted, bonus credits, and settlement countdown
   */
  async getDoctorLedger(doctorId: string) {
    let payments: any[] = [];
    let penaltyLogs: any[] = [];
    let activeBonusPercent = 0;

    if (this.prisma.isConnected) {
      try {
        [payments, penaltyLogs, activeBonusPercent] = await Promise.all([
          this.prisma.payment.findMany({
            where: {
              doctor_id: doctorId,
              status: PaymentRecordStatus.SUCCESS,
            },
            include: {
              booking: {
                include: { patient: true },
              },
            },
            orderBy: { created_at: 'desc' },
          }),
          this.prisma.auditLog
            .findMany({
              where: {
                user_id: doctorId,
                action: 'DOCTOR_NO_SHOW_PENALTY',
              },
              orderBy: { timestamp: 'desc' },
            })
            .catch(() => []),
          this.getActiveDoctorBonusPercent(doctorId),
        ]);
      } catch (err: any) {
        this.logger.warn(`Prisma doctor ledger query error: ${err?.message}`);
      }
    }

    if (payments.length === 0) {
      for (const p of this.memoryPayments.values()) {
        if (p.doctor_id === doctorId && p.status === PaymentRecordStatus.SUCCESS) {
          payments.push(p);
        }
      }
    }

    let totalAccruedNaira = 0;
    let totalPaidNaira = 0;

    for (const p of payments) {
      const accruedFee = Number(p.doctor_accrued_fee);
      if (p.payout_cycle_status === PayoutCycleStatus.ACCRUED) {
        totalAccruedNaira += accruedFee;
      } else {
        totalPaidNaira += accruedFee;
      }
    }

    const parsedPenalties = penaltyLogs
      .map((log) => {
        try {
          const parsed = JSON.parse(log.target_record);
          return {
            id: log.id,
            booking_id: parsed.booking_id || '',
            provider_reference: 'PENALTY-NO-ATTENDANCE',
            doctor_accrued_fee: -Math.abs(Number(parsed.penalty_ngn || 0)),
            penalty_ngn: Math.abs(Number(parsed.penalty_ngn || 0)),
            payout_cycle_status: 'PENALTY_DEDUCTED',
            created_at: log.timestamp,
          };
        } catch {
          return null;
        }
      })
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const totalPenaltiesNaira = parsedPenalties.reduce((sum, p) => sum + p.penalty_ngn, 0);
    const netAccruedNaira = Math.round((totalAccruedNaira - totalPenaltiesNaira) * 100) / 100;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDay = now.getDate();

    let nextSettlementDate: Date;
    if (currentDay <= 15) {
      nextSettlementDate = new Date(currentYear, currentMonth, 15, 23, 59, 59);
    } else {
      nextSettlementDate = new Date(currentYear, currentMonth + 1, 1, 23, 59, 59);
    }

    const diffMs = nextSettlementDate.getTime() - now.getTime();
    const daysUntilSettlement = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    const hoursUntilSettlement = Math.max(
      0,
      Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    );

    const paymentEntries = payments.map((p) => ({
      id: p.id,
      booking_id: p.booking_id,
      provider_reference: p.provider_reference,
      doctor_accrued_fee: Number(p.doctor_accrued_fee),
      payout_cycle_status: p.payout_cycle_status,
      created_at: p.created_at,
    }));

    return {
      doctor_id: doctorId,
      payout_cycle: 'BIWEEKLY (1st and 15th of every month)',
      completed_consultations: payments.length,
      total_accrued_ngn: netAccruedNaira,
      gross_accrued_ngn: Math.round(totalAccruedNaira * 100) / 100,
      penalties_deducted_ngn: Math.round(totalPenaltiesNaira * 100) / 100,
      active_bonus_percent: activeBonusPercent,
      entries: [...paymentEntries, ...parsedPenalties].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
      summary: {
        total_accrued_naira: netAccruedNaira,
        total_paid_out_naira: Math.round(totalPaidNaira * 100) / 100,
        penalties_deducted_naira: Math.round(totalPenaltiesNaira * 100) / 100,
        completed_paid_consultations: payments.length,
      },
      settlement_schedule: {
        next_settlement_date: nextSettlementDate.toISOString(),
        countdown: {
          days: daysUntilSettlement,
          hours: hoursUntilSettlement,
          display: `${daysUntilSettlement} days, ${hoursUntilSettlement} hours remaining until direct bank deposit`,
        },
      },
      breakdown: payments.map((p) => ({
        payment_id: p.id,
        booking_id: p.booking_id,
        patient_name: p.booking?.patient?.name || 'Patient',
        patient_public_id: p.booking?.patient?.public_id || 'PAT-N/A',
        gross_fee_naira: Number(p.amount),
        platform_commission_20: Number(p.platform_commission),
        doctor_net_earned_80: Number(p.doctor_accrued_fee),
        payout_status: p.payout_cycle_status,
        date: p.created_at,
      })),
    };
  }
}
