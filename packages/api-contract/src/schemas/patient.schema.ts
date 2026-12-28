import { z } from 'zod';

export const BiologicalSexEnum = z.enum(['MALE', 'FEMALE', 'INTERSEX', 'PREFER_NOT_TO_SAY']);
export type BiologicalSex = z.infer<typeof BiologicalSexEnum>;

export const BloodGroupEnum = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN']);
export type BloodGroup = z.infer<typeof BloodGroupEnum>;

export const GenotypeEnum = z.enum(['AA', 'AS', 'SS', 'AC', 'SC', 'UNKNOWN']);
export type Genotype = z.infer<typeof GenotypeEnum>;

export const AllergySeverityEnum = z.enum(['MILD', 'MODERATE', 'SEVERE', 'SEVERE_ANAPHYLAXIS']);
export type AllergySeverity = z.infer<typeof AllergySeverityEnum>;

export const MedicalHistoryItemSchema = z.object({
  name: z.string(),
  diagnosed_year: z.number().int().optional(),
  notes: z.string().optional(),
});

export const AllergyItemSchema = z.object({
  allergen: z.string().optional(),
  substance: z.string().optional(),
  reaction: z.string().optional(),
  severity: AllergySeverityEnum.optional(),
});

export const CategorizedAllergiesSchema = z.object({
  no_known_allergies: z.boolean().default(false),
  drug_allergies: z.array(AllergyItemSchema).default([]),
  food_allergies: z.array(AllergyItemSchema).default([]),
  environmental_allergies: z.array(AllergyItemSchema).default([]),
});
export type CategorizedAllergies = z.infer<typeof CategorizedAllergiesSchema>;

export const HistoryDisclosureEnum = z.enum(['HAS_ITEMS', 'NONE', 'PREFER_NOT_TO_SAY']);
export type HistoryDisclosure = z.infer<typeof HistoryDisclosureEnum>;

export const MedicationItemSchema = z.object({
  drug_name: z.string().optional(),
  name: z.string().optional(),
  dosage: z.string().optional(),
  frequency: z.string().optional(),
});

export const MedicationDisclosureSchema = z.object({
  disclosure: HistoryDisclosureEnum.default('HAS_ITEMS'),
  items: z.array(MedicationItemSchema).default([]),
});

export const PastSurgeryItemSchema = z.object({
  procedure: z.string(),
  year: z.union([z.number().int(), z.string()]).optional(),
  notes: z.string().optional(),
});

export const PastSurgeryDisclosureSchema = z.object({
  disclosure: HistoryDisclosureEnum.default('HAS_ITEMS'),
  items: z.array(PastSurgeryItemSchema).default([]),
});

export const EmergencyContactSchema = z.object({
  name: z.string().min(2),
  relationship: z.string().min(2),
  phone: z.string().min(7),
  location: z.string().optional(),
});
export type EmergencyContact = z.infer<typeof EmergencyContactSchema>;

export const PatientProfileSchema = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().uuid(),
  date_of_birth: z.coerce.date().nullable().optional(),
  biological_sex: BiologicalSexEnum.nullable().optional(),
  marital_status: z.string().nullable().optional(),
  occupation: z.string().nullable().optional(),
  blood_group: BloodGroupEnum.nullable().optional(),
  genotype: GenotypeEnum.nullable().optional(),
  height_cm: z.number().positive().max(260).nullable().optional(),
  weight_kg: z.number().positive().max(400).nullable().optional(),
  residential_state: z.string().nullable().optional(),
  residential_city: z.string().nullable().optional(),
  preferred_languages: z.array(z.string()).default(['English']),
  no_known_allergies: z.boolean().default(false),
  drug_allergies: z.array(AllergyItemSchema).default([]),
  food_allergies: z.array(AllergyItemSchema).default([]),
  environmental_allergies: z.array(AllergyItemSchema).default([]),
  allergies: z.union([z.string(), z.array(AllergyItemSchema), z.any()]).nullable().optional(),
  existing_conditions: z.union([z.string(), z.array(MedicalHistoryItemSchema), z.any()]).nullable().optional(),
  current_medications: z
    .union([z.string(), z.array(MedicationItemSchema), MedicationDisclosureSchema, z.any()])
    .nullable()
    .optional(),
  past_surgeries: z
    .union([z.array(PastSurgeryItemSchema), PastSurgeryDisclosureSchema, z.any()])
    .default([]),
  emergency_contact: EmergencyContactSchema.nullable().optional(),
});

export type PatientProfile = z.infer<typeof PatientProfileSchema>;

export const UpdatePatientIntakeDtoSchema = PatientProfileSchema.omit({
  id: true,
  user_id: true,
});
export type UpdatePatientIntakeDto = z.infer<typeof UpdatePatientIntakeDtoSchema>;

export const UpdatePatientProfileDtoSchema = UpdatePatientIntakeDtoSchema.extend({
  full_name: z.string().min(2).optional(),
  phone: z.string().min(7).optional(),
}).partial();
export type UpdatePatientProfileDto = z.infer<typeof UpdatePatientProfileDtoSchema>;
