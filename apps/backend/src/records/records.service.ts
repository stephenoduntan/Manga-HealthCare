import { BadRequestException, Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateIntakeDto } from './dto/update-intake.dto';

@Injectable()
export class RecordsService {
  private readonly logger = new Logger(RecordsService.name);

  // In-memory fallback
  private memoryPatientProfiles = new Map<string, any>();

  constructor(private prisma: PrismaService) {}

  /**
   * Retrieves complete patient medical record and consultations
   */
  async getPatientRecord(patientId: string) {
    if (this.prisma.isConnected) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { id: patientId },
          include: {
            patient_profile: true,
            patient_bookings: {
              include: {
                consultation: {
                  include: { prescriptions: true },
                },
                doctor: {
                  include: { doctor_profile: true },
                },
              },
              orderBy: { created_at: 'desc' },
            },
          },
        });
        if (user) return user;
      } catch (err: any) {
        this.logger.warn(`Failed to fetch patient record from DB: ${err?.message}`);
      }
    }

    const mem = this.memoryPatientProfiles.get(patientId);
    if (mem) return mem;

    throw new NotFoundException(`Patient record for ${patientId} not found`);
  }

  /**
   * Updates clinical intake & comprehensive bio-data details
   */
  async updatePatientIntake(patientId: string, dto: UpdateIntakeDto) {
    const drugAllergies = Array.isArray(dto.drug_allergies) ? dto.drug_allergies : undefined;
    const foodAllergies = Array.isArray(dto.food_allergies) ? dto.food_allergies : undefined;
    const envAllergies = Array.isArray(dto.environmental_allergies)
      ? dto.environmental_allergies
      : undefined;

    const flattenedCategorized = [
      ...(drugAllergies || [])
        .map((a: any) => (typeof a === 'string' ? a : a?.substance || a?.allergen))
        .filter(Boolean),
      ...(foodAllergies || [])
        .map((a: any) => (typeof a === 'string' ? a : a?.substance || a?.allergen))
        .filter(Boolean),
      ...(envAllergies || [])
        .map((a: any) => (typeof a === 'string' ? a : a?.substance || a?.allergen))
        .filter(Boolean),
    ];

    const mergedAllergies =
      dto.no_known_allergies === true
        ? []
        : flattenedCategorized.length > 0
        ? flattenedCategorized
        : [
            ...(Array.isArray(dto.allergies) ? dto.allergies : dto.allergies ? [dto.allergies] : []),
            ...(dto.other_allergy?.trim() ? [dto.other_allergy.trim()] : []),
          ];

    const baseConditions = dto.existing_conditions ?? dto.chronic_conditions;
    const mergedConditions = [
      ...(Array.isArray(baseConditions) ? baseConditions : baseConditions ? [baseConditions] : []),
      ...(dto.other_condition?.trim() ? [dto.other_condition.trim()] : []),
    ];

    const profilePatch: Record<string, any> = {
      ...(dto.date_of_birth ? { date_of_birth: new Date(dto.date_of_birth) } : {}),
      ...(dto.biological_sex !== undefined ? { biological_sex: dto.biological_sex } : {}),
      ...(dto.marital_status !== undefined ? { marital_status: dto.marital_status } : {}),
      ...(dto.occupation !== undefined ? { occupation: dto.occupation } : {}),
      ...(dto.blood_group !== undefined ? { blood_group: dto.blood_group } : {}),
      ...(dto.genotype !== undefined ? { genotype: dto.genotype } : {}),
      ...(dto.height_cm !== undefined ? { height_cm: dto.height_cm } : {}),
      ...(dto.weight_kg !== undefined ? { weight_kg: dto.weight_kg } : {}),
      ...(dto.residential_state !== undefined ? { residential_state: dto.residential_state } : {}),
      ...(dto.residential_city !== undefined ? { residential_city: dto.residential_city } : {}),
      ...(dto.preferred_languages ? { preferred_languages: dto.preferred_languages } : {}),
      ...(dto.no_known_allergies !== undefined ? { no_known_allergies: dto.no_known_allergies } : {}),
      ...(drugAllergies !== undefined
        ? { drug_allergies: dto.no_known_allergies ? [] : drugAllergies }
        : {}),
      ...(foodAllergies !== undefined
        ? { food_allergies: dto.no_known_allergies ? [] : foodAllergies }
        : {}),
      ...(envAllergies !== undefined
        ? { environmental_allergies: dto.no_known_allergies ? [] : envAllergies }
        : {}),
      ...(dto.allergies !== undefined ||
      dto.other_allergy !== undefined ||
      dto.no_known_allergies !== undefined ||
      flattenedCategorized.length > 0
        ? { allergies: mergedAllergies }
        : {}),
      ...(dto.existing_conditions !== undefined ||
      dto.chronic_conditions !== undefined ||
      dto.other_condition !== undefined
        ? { existing_conditions: mergedConditions }
        : {}),
      ...(dto.current_medications !== undefined
        ? { current_medications: dto.current_medications }
        : {}),
      ...(dto.past_surgeries !== undefined ? { past_surgeries: dto.past_surgeries } : {}),
      ...(dto.emergency_contact !== undefined ? { emergency_contact: dto.emergency_contact } : {}),
    };

    if (this.prisma.isConnected) {
      try {
        const cleanPhone = dto.phone?.trim();
        if (cleanPhone) {
          const collision = await this.prisma.user.findFirst({
            where: { phone: cleanPhone, id: { not: patientId } },
            select: { id: true },
          });
          if (collision) {
            throw new BadRequestException('This phone number is already registered to another account.');
          }
        }
        if (
          dto.full_name?.trim() ||
          cleanPhone ||
          dto.residential_state?.trim() ||
          dto.residential_city?.trim()
        ) {
          await this.prisma.user.update({
            where: { id: patientId },
            data: {
              ...(dto.full_name?.trim() ? { name: dto.full_name.trim() } : {}),
              ...(cleanPhone ? { phone: cleanPhone } : {}),
              ...(dto.residential_state?.trim()
                ? { location_state: dto.residential_state.trim() }
                : {}),
              ...(dto.residential_city?.trim()
                ? { location_city: dto.residential_city.trim() }
                : {}),
            },
          });
        }
        const profile = await this.prisma.patientProfile.upsert({
          where: { user_id: patientId },
          create: {
            user_id: patientId,
            preferred_languages: dto.preferred_languages || ['English'],
            ...profilePatch,
          },
          update: profilePatch,
        });

        await this.prisma.auditLog
          .create({
            data: {
              user_id: patientId,
              action: 'PATIENT_PROFILE_UPDATED',
              target_record: `PATIENT_PROFILE:${profile.id}`,
            },
          })
          .catch(() => undefined);

        return {
          success: true,
          profile,
          message: 'Patient medical bio-data & intake profile updated successfully.',
        };
      } catch (err: any) {
        this.logger.warn(`Failed to update patient intake in DB: ${err?.message}`);
      }
    }

    // Memory fallback
    const prev = this.memoryPatientProfiles.get(patientId) || {};
    const mem = {
      ...prev,
      user_id: patientId,
      full_name: dto.full_name || prev.full_name,
      preferred_languages: dto.preferred_languages || prev.preferred_languages || ['English'],
      allergies: mergedAllergies,
      existing_conditions: mergedConditions,
      ...profilePatch,
    };
    this.memoryPatientProfiles.set(patientId, mem);

    return {
      success: true,
      profile: mem,
      message: 'Patient medical bio-data & intake profile updated successfully.',
    };
  }

  /**
   * Retrieves NDPR Audit Log entries for Admin
   */
  async getAuditLogs(limit = 100) {
    if (this.prisma.isConnected) {
      try {
        return await this.prisma.auditLog.findMany({
          take: limit,
          orderBy: { timestamp: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                public_id: true,
                name: true,
                role: true,
              },
            },
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to fetch audit logs: ${err?.message}`);
      }
    }
    return [];
  }
}
