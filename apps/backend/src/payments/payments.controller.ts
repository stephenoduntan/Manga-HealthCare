import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Optional,
  Param,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { InitializePaymentDto } from './dto/initialize-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { PaystackAdapter } from '../integrations/paystack.adapter';
import { FlutterwaveAdapter } from '../integrations/flutterwave.adapter';

@Controller('api/v1/payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    @Optional() private readonly paystack?: PaystackAdapter,
    @Optional() private readonly flutterwave?: FlutterwaveAdapter,
  ) {}

  @Post('initialize')
  @Roles('PATIENT', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async initializePayment(@Body() dto: InitializePaymentDto) {
    return this.paymentsService.initializePayment(dto);
  }

  @Get('verify/:reference')
  @Roles('PATIENT', 'ADMIN')
  async verifyPaymentByParam(
    @Param('reference') reference: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.verifyPayment({ reference }, user);
  }

  @Post('verify')
  @Roles('PATIENT', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async verifyPayment(
    @Body() dto: VerifyPaymentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.verifyPayment(dto, user);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Body() body: any,
    @Headers('x-paystack-signature') paystackSig?: string,
    @Headers('verif-hash') flutterwaveSig?: string,
  ) {
    if (paystackSig && this.paystack) {
      const payload = req.rawBody || JSON.stringify(body ?? {});
      if (!this.paystack.verifyWebhookSignature(payload, paystackSig)) {
        throw new UnauthorizedException('Invalid Paystack webhook signature');
      }
    } else if (flutterwaveSig && this.flutterwave) {
      if (!this.flutterwave.verifyWebhookSignature(flutterwaveSig)) {
        throw new UnauthorizedException('Invalid Flutterwave webhook signature');
      }
    } else if (
      process.env.NODE_ENV === 'production' ||
      this.paystack?.isConfigured() ||
      Boolean(
        process.env.FLUTTERWAVE_SECRET_HASH?.trim() ||
          process.env.FLUTTERWAVE_WEBHOOK_HASH?.trim(),
      )
    ) {
      throw new UnauthorizedException('Missing payment webhook signature');
    }

    const signature = paystackSig || flutterwaveSig;
    return this.paymentsService.handleWebhook(body, signature);
  }

  @Get('doctor/ledger')
  @Roles('DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  async getDoctorLedger(@CurrentUser('id') doctorId: string) {
    return this.paymentsService.getDoctorLedger(doctorId);
  }

  @Get('breakdown/:bookingId')
  @Roles('PATIENT', 'DOCTOR', 'LOCUM', 'THERAPIST', 'ADMIN')
  async getFeeBreakdown(@Param('bookingId') bookingId: string) {
    return this.paymentsService.calculateFeeAndSplit(bookingId);
  }
}
