import { z } from 'zod';

export const AdminOnboardRoleEnum = z.enum([
  'PATIENT',
  'DOCTOR',
  'THERAPIST',
  'LOCUM',
  'PARTNER',
]);
export type AdminOnboardRole = z.infer<typeof AdminOnboardRoleEnum>;

export const AdminOnboardUserDtoSchema = z.object({
  role: AdminOnboardRoleEnum,
  name: z.string().min(2, 'Full name or primary contact name is required'),
  email: z.string().email().optional(),
  phone: z.string().min(7, 'Valid phone number is required'),
  location_state: z.string().optional(),
  location_city: z.string().optional(),
  send_invite_email: z.boolean().default(true),
  // Doctor / Therapist / Locum fields
  mdcn_license_number: z.string().optional(),
  specialty: z.string().optional(),
  medical_degree_details: z.string().optional(),
  years_experience: z.number().int().min(0).max(70).optional(),
  consultation_fee: z.number().min(0).optional(),
  followup_fee: z.number().min(0).optional(),
  pre_verify: z.boolean().default(false),
  // Partner fields
  facility_name: z.string().optional(),
  facility_type: z
    .enum([
      'PHARMACY',
      'LABORATORY',
      'DIAGNOSTIC_CENTER',
      'HOSPITAL',
      'DIAGNOSTIC_LAB',
      'REFERRAL_CLINIC',
    ])
    .optional(),
  license_number: z.string().optional(),
  address: z.string().optional(),
  contact_person: z.string().optional(),
  // Patient optional baseline bio-data
  blood_group: z.string().optional(),
  genotype: z.string().optional(),
});
export type AdminOnboardUserDto = z.infer<typeof AdminOnboardUserDtoSchema>;

export const AdminUserStatusActionEnum = z.enum([
  'SUSPEND',
  'ACTIVATE',
  'VERIFY_MDCN',
  'ISSUE_LOCUM_ID',
  'VERIFY_PARTNER',
  'REJECT_VERIFICATION',
]);

export const AdminUpdateUserStatusDtoSchema = z.object({
  action: AdminUserStatusActionEnum,
  reason: z.string().optional(),
});
export type AdminUpdateUserStatusDto = z.infer<typeof AdminUpdateUserStatusDtoSchema>;

export const ActivityCategoryEnum = z.enum([
  'REGISTRATION',
  'TRIAGE',
  'BOOKING',
  'PAYMENT',
  'CONSULTATION',
  'PARTNER',
  'SUPPORT',
  'AUDIT',
]);

export const ActivityFeedEventSchema = z.object({
  id: z.string(),
  category: ActivityCategoryEnum,
  title: z.string(),
  description: z.string(),
  actor_public_id: z.string().optional(),
  actor_name: z.string().optional(),
  actor_role: z.string().optional(),
  target_ref: z.string().optional(),
  severity: z.enum(['INFO', 'SUCCESS', 'WARNING', 'CRITICAL']).default('INFO'),
  timestamp: z.string(),
});
export type ActivityFeedEvent = z.infer<typeof ActivityFeedEventSchema>;
