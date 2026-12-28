export type RegulatoryBodyCode = 'MDCN' | 'CPCN/CASSON' | 'NACP/NPA' | 'IDN';

export type ClinicianSpecialtySectionKey = 'mental-behavioral' | 'medical';

export type ClinicianSpecialtyValue =
  | 'Clinical Psychologist'
  | 'Counsellor'
  | 'Psychiatrist'
  | 'Cardiology'
  | 'Pediatrics'
  | 'ENT & Allergy'
  | 'General Practitioner'
  | 'Dentistry'
  | 'Dietitian'
  | 'Family Care'
  | 'Neurology'
  | "Women's Health"
  | 'Pain Management'
  | 'Urology'
  | 'Dermatology'
  | 'Gastroenterology'
  | 'Oncology';

export interface ClinicianSpecialtyOption {
  slug: string;
  value: ClinicianSpecialtyValue;
  shortLabel: string;
  label: string;
  section: ClinicianSpecialtySectionKey;
  regulatoryBody: RegulatoryBodyCode;
  sectionTitle: string;
  licenseLabel: string;
  licensePlaceholder: string;
  certificateLabel: string;
  certificateDescription: string;
  isMentalHealth: boolean;
  pricingTier: 'GENERAL' | 'THERAPY';
  canPrescribe: boolean;
  supportsInstantQueue: boolean;
  defaultSlotMinutes: 30 | 45;
  aliases?: string[];
}

export const CLINICIAN_SPECIALTY_OPTIONS: ClinicianSpecialtyOption[] = [
  /* ------------------------------------------------------------------------ */
  /* Section 1: Mental & Behavioral Health (6 specialties)                    */
  /* ------------------------------------------------------------------------ */
  {
    slug: 'clinical-psychologist',
    value: 'Clinical Psychologist',
    shortLabel: 'Clinical Psychology',
    label: 'Clinical Psychologist (NACP/NPA)',
    section: 'mental-behavioral',
    regulatoryBody: 'NACP/NPA',
    sectionTitle: 'NACP / NPA Clinical Psychology Registration Verification',
    licenseLabel: 'NACP / NPA Registration Number *',
    licensePlaceholder: 'e.g. NPA/CP/3318 or NACP-4490',
    certificateLabel: 'NACP / NPA Clinical Psychology Practicing Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Nigerian Association of Clinical Psychologists (NACP / NPA) practicing certificate.',
    isMentalHealth: true,
    pricingTier: 'THERAPY',
    canPrescribe: false,
    supportsInstantQueue: false,
    defaultSlotMinutes: 45,
    aliases: ['clinical psychology', 'clinical psychology / therapy', 'psychologist', 'psychology'],
  },
  {
    slug: 'counsellor',
    value: 'Counsellor',
    shortLabel: 'Counselling',
    label: 'Counsellor (CPCN/CASSON)',
    section: 'mental-behavioral',
    regulatoryBody: 'CPCN/CASSON',
    sectionTitle: 'CPCN / CASSON Counselling Registration Verification',
    licenseLabel: 'CPCN / CASSON Registration Number *',
    licensePlaceholder: 'e.g. CASSON/REG/2041 or CPCN-1092',
    certificateLabel: 'CPCN / CASSON Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current CPCN or CASSON accreditation certificate for Admin compliance review.',
    isMentalHealth: true,
    pricingTier: 'THERAPY',
    canPrescribe: false,
    supportsInstantQueue: false,
    defaultSlotMinutes: 45,
    aliases: ['counselling', 'counseling', 'counselor'],
  },
  {
    slug: 'psychiatrist',
    value: 'Psychiatrist',
    shortLabel: 'Psychiatry',
    label: 'Psychiatrist (MDCN)',
    section: 'mental-behavioral',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Psychiatry License Verification',
    licenseLabel: 'MDCN Practicing / Psychiatry Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/51042',
    certificateLabel: 'Annual MDCN Practicing & Psychiatry Specialist Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing Certificate & Fellowship documentation.',
    isMentalHealth: true,
    pricingTier: 'THERAPY',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 45,
    aliases: ['psychiatry', 'mental health', 'mental health & therapy'],
  },
  {
    slug: 'cardiology',
    value: 'Cardiology',
    shortLabel: 'Cardiology',
    label: 'Cardiology (MDCN)',
    section: 'mental-behavioral',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Cardiology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Cardiology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/62108',
    certificateLabel: 'Annual MDCN Practicing & Cardiology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Cardiology specialist documentation.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['cardiologist', 'heart'],
  },
  {
    slug: 'pediatrics',
    value: 'Pediatrics',
    shortLabel: 'Pediatrics',
    label: 'Pediatrics (MDCN)',
    section: 'mental-behavioral',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Paediatrics Specialist Verification',
    licenseLabel: 'MDCN Practicing / Paediatrics Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/71402',
    certificateLabel: 'Annual MDCN Practicing & Paediatrics Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Paediatrics qualification.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['paediatrics', 'pediatrician', 'paediatrician'],
  },
  {
    slug: 'ent-and-allergy',
    value: 'ENT & Allergy',
    shortLabel: 'ENT & Allergy',
    label: 'ENT & Allergy (MDCN)',
    section: 'mental-behavioral',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN ENT & Allergy Verification',
    licenseLabel: 'MDCN Practicing / Otorhinolaryngology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/58320',
    certificateLabel: 'Annual MDCN Practicing & ENT Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and ENT / Allergy documentation.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['ent', 'allergy', 'otorhinolaryngology', 'ent & allergy'],
  },

  /* ------------------------------------------------------------------------ */
  /* Section 2: Medical (11 specialties)                                      */
  /* ------------------------------------------------------------------------ */
  {
    slug: 'general-practitioner',
    value: 'General Practitioner',
    shortLabel: 'General Practice',
    label: 'General Practitioner (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Practicing License Verification',
    licenseLabel: 'MDCN Folio / License Number *',
    licensePlaceholder: 'e.g. MDCN/R/48291',
    certificateLabel: 'Annual MDCN Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Annual MDCN Practicing License so Operations can verify your medical standing.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: true,
    defaultSlotMinutes: 30,
    aliases: ['general practice', 'general practice (gp)', 'gp', 'primary care', 'general physician'],
  },
  {
    slug: 'dentistry',
    value: 'Dentistry',
    shortLabel: 'Dentistry',
    label: 'Dentistry (MDCN Dental)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Dental License Verification',
    licenseLabel: 'MDCN Dental Folio Number *',
    licensePlaceholder: 'e.g. MDCN/D/14920',
    certificateLabel: 'Annual MDCN Dental Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Annual MDCN Dental Practicing License (BDS) for Admin compliance review.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['dentist', 'dental', 'dental surgeon'],
  },
  {
    slug: 'dietitian',
    value: 'Dietitian',
    shortLabel: 'Dietitian',
    label: 'Dietitian (IDN)',
    section: 'medical',
    regulatoryBody: 'IDN',
    sectionTitle: 'IDN Clinical Dietetics Registration Verification',
    licenseLabel: 'IDN / DAN Registration Number *',
    licensePlaceholder: 'e.g. IDN/RD/2281',
    certificateLabel: 'IDN / Dietitians Association Registration Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active Institute for Dietetics in Nigeria (IDN) registration certificate.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: false,
    supportsInstantQueue: false,
    defaultSlotMinutes: 45,
    aliases: ['dietetics', 'nutrition', 'dietition', 'clinical dietetics'],
  },
  {
    slug: 'family-care',
    value: 'Family Care',
    shortLabel: 'Family Care',
    label: 'Family Care (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Family Medicine Verification',
    licenseLabel: 'MDCN Practicing / Family Medicine Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/49812',
    certificateLabel: 'Annual MDCN Practicing & Family Medicine Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Family Medicine credentials.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['family medicine', 'family physician', 'household care'],
  },
  {
    slug: 'neurology',
    value: 'Neurology',
    shortLabel: 'Neurology',
    label: 'Neurology (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Neurology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Neurology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/53104',
    certificateLabel: 'Annual MDCN Practicing & Neurology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Neurology specialist documentation.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['neurologist'],
  },
  {
    slug: 'womens-health',
    value: "Women's Health",
    shortLabel: "Woman's Health",
    label: "Women's Health (MDCN)",
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: "MDCN Women's Health & OB/GYN Verification",
    licenseLabel: 'MDCN Practicing / OB-GYN Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/60491',
    certificateLabel: "Annual MDCN Practicing & OB/GYN Certificate (PDF, JPG, PNG) *",
    certificateDescription:
      "Upload your active MDCN Annual Practicing License and Obstetrics/Gynaecology credentials.",
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ["woman's health", 'womens health', 'gynaecology', 'gynecology', 'obgyn', 'ob/gyn'],
  },
  {
    slug: 'pain-management',
    value: 'Pain Management',
    shortLabel: 'Pain Management',
    label: 'Pain Management (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Pain Management Verification',
    licenseLabel: 'MDCN Practicing / Pain Medicine Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/54912',
    certificateLabel: 'Annual MDCN Practicing & Pain Management Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Pain / Musculoskeletal documentation.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['pain medicine', 'musculoskeletal', 'rheumatology'],
  },
  {
    slug: 'urology',
    value: 'Urology',
    shortLabel: 'Urology',
    label: 'Urology (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Urology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Urology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/56721',
    certificateLabel: 'Annual MDCN Practicing & Urology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Urology credentials.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['urologist'],
  },
  {
    slug: 'dermatology',
    value: 'Dermatology',
    shortLabel: 'Dermatology',
    label: 'Dermatology (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Dermatology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Dermatology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/59044',
    certificateLabel: 'Annual MDCN Practicing & Dermatology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Dermatology specialist credentials.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['dermatologist', 'skin'],
  },
  {
    slug: 'gastroenterology',
    value: 'Gastroenterology',
    shortLabel: 'Gastroenterology',
    label: 'Gastroenterology (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Gastroenterology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Gastroenterology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/61209',
    certificateLabel: 'Annual MDCN Practicing & Gastroenterology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Gastroenterology credentials.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 30,
    aliases: ['gastroenterologist', 'gi', 'digestive'],
  },
  {
    slug: 'oncology',
    value: 'Oncology',
    shortLabel: 'Oncology',
    label: 'Oncology (MDCN)',
    section: 'medical',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Clinical Oncology Specialist Verification',
    licenseLabel: 'MDCN Practicing / Oncology Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/50819',
    certificateLabel: 'Annual MDCN Practicing & Oncology Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing License and Clinical Oncology credentials.',
    isMentalHealth: false,
    pricingTier: 'GENERAL',
    canPrescribe: true,
    supportsInstantQueue: false,
    defaultSlotMinutes: 45,
    aliases: ['oncologist', 'clinical oncology'],
  },
];

export const CLINICIAN_SPECIALTY_GROUPS: Array<{
  key: ClinicianSpecialtySectionKey;
  title: string;
  options: ClinicianSpecialtyOption[];
}> = [
  {
    key: 'mental-behavioral',
    title: 'Mental & Behavioral Health',
    options: CLINICIAN_SPECIALTY_OPTIONS.filter((o) => o.section === 'mental-behavioral'),
  },
  {
    key: 'medical',
    title: 'Medical',
    options: CLINICIAN_SPECIALTY_OPTIONS.filter((o) => o.section === 'medical'),
  },
];

function normalizeKey(input?: string | null): string {
  return (input || '')
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ');
}

export function getSpecialtyMeta(valueOrSlug?: string | null): ClinicianSpecialtyOption {
  const norm = normalizeKey(valueOrSlug);
  const gp = CLINICIAN_SPECIALTY_OPTIONS.find((o) => o.slug === 'general-practitioner')!;

  if (!norm) return gp;

  // 1. Exact slug or value or shortLabel match
  const exact = CLINICIAN_SPECIALTY_OPTIONS.find(
    (o) =>
      o.slug === norm ||
      normalizeKey(o.value) === norm ||
      normalizeKey(o.shortLabel) === norm ||
      normalizeKey(o.label) === norm ||
      (o.aliases || []).some((a) => normalizeKey(a) === norm),
  );
  if (exact) return exact;

  // 2. Partial match by distinct specialty keyword
  const partial = CLINICIAN_SPECIALTY_OPTIONS.find((o) => {
    const valKey = normalizeKey(o.value);
    if (o.slug !== 'general-practitioner' && (norm.includes(valKey) || norm.includes(o.slug))) {
      return true;
    }
    return (o.aliases || []).some((a) => {
      const ak = normalizeKey(a);
      return ak.length >= 4 && norm.includes(ak);
    });
  });
  if (partial) return partial;

  if (norm.includes('psychiatr')) {
    return CLINICIAN_SPECIALTY_OPTIONS.find((o) => o.slug === 'psychiatrist') || gp;
  }
  if (norm.includes('psycholog')) {
    return CLINICIAN_SPECIALTY_OPTIONS.find((o) => o.slug === 'clinical-psychologist') || gp;
  }
  if (norm.includes('counsel')) {
    return CLINICIAN_SPECIALTY_OPTIONS.find((o) => o.slug === 'counsellor') || gp;
  }
  return gp;
}

export function matchesClinicianSpecialty(
  doctorSpecialty?: string | null,
  selectedSpecialty?: ClinicianSpecialtyValue | string | null,
): boolean {
  if (!selectedSpecialty) return true;
  const targetMeta = getSpecialtyMeta(selectedSpecialty);
  const raw = normalizeKey(doctorSpecialty);

  if (!raw) {
    return targetMeta.slug === 'general-practitioner';
  }

  const docMeta = getSpecialtyMeta(doctorSpecialty);
  if (docMeta.slug === targetMeta.slug) return true;

  // Do NOT conflate Family Care or specialists with General Practitioner
  if (targetMeta.slug === 'general-practitioner') {
    return (
      raw.includes('general') ||
      raw === 'gp' ||
      raw.includes('primary care') ||
      raw.includes('internal medicine')
    );
  }
  if (targetMeta.isMentalHealth) {
    if (targetMeta.slug === 'psychiatrist') return raw.includes('psychiatr');
    if (targetMeta.slug === 'counsellor') return raw.includes('counsel');
    if (targetMeta.slug === 'clinical-psychologist') return raw.includes('psycholog');
  }
  return false;
}

/* -------------------------------------------------------------------------- */
/* Canonical Partner Facility Types (4 Types + Legacy Alias Normalization)    */
/* -------------------------------------------------------------------------- */

export type CanonicalPartnerFacilityType =
  | 'PHARMACY'
  | 'LABORATORY'
  | 'DIAGNOSTIC_CENTER'
  | 'HOSPITAL';

export interface PartnerFacilityTypeOption {
  value: CanonicalPartnerFacilityType;
  label: string;
  regulatoryBody: 'PCN' | 'MLSCN' | 'RRBN' | 'HEFAMAA';
  licenseLabel: string;
  licensePlaceholder: string;
  shortDesc: string;
}

export const PARTNER_FACILITY_TYPE_OPTIONS: PartnerFacilityTypeOption[] = [
  {
    value: 'PHARMACY',
    label: 'Retail / Community Pharmacy (PCN)',
    regulatoryBody: 'PCN',
    licenseLabel: 'PCN Premises & Superintendent Pharmacist License Number *',
    licensePlaceholder: 'e.g. PCN-LAG-88412',
    shortDesc: 'Dispense verified MDCN e-prescriptions via PAT-XXXX counter lookup.',
  },
  {
    value: 'LABORATORY',
    label: 'Diagnostic Laboratory (MLSCN)',
    regulatoryBody: 'MLSCN',
    licenseLabel: 'MLSCN Medical Laboratory Registration Number *',
    licensePlaceholder: 'e.g. MLSCN-LAB-44102',
    shortDesc: 'Verify lab requisitions and upload signed diagnostic PDF reports.',
  },
  {
    value: 'DIAGNOSTIC_CENTER',
    label: 'Radiology / Imaging Center (RRBN)',
    regulatoryBody: 'RRBN',
    licenseLabel: 'RRBN / Radiology Facility Accreditation Number *',
    licensePlaceholder: 'e.g. RRBN-RAD-11920',
    shortDesc: 'Receive imaging referrals (X-ray, Ultrasound, CT/MRI) and return reports.',
  },
  {
    value: 'HOSPITAL',
    label: 'Referral Hospital / Clinic (HEFAMAA)',
    regulatoryBody: 'HEFAMAA',
    licenseLabel: 'HEFAMAA / State MoH Facility Registration Number *',
    licensePlaceholder: 'e.g. HEFAMAA-HSP-09241',
    shortDesc: 'Accept clinical referrals with full scoped continuity summaries.',
  },
];

export function normalizePartnerFacilityType(raw?: string | null): CanonicalPartnerFacilityType {
  const norm = (raw || '').trim().toUpperCase();
  if (norm === 'DIAGNOSTIC_LAB' || norm === 'LABORATORY' || norm === 'LAB') return 'LABORATORY';
  if (
    norm === 'DIAGNOSTIC_CENTER' ||
    norm === 'RADIOLOGY_CENTER' ||
    norm === 'RADIOLOGY' ||
    norm === 'IMAGING'
  ) {
    return 'DIAGNOSTIC_CENTER';
  }
  if (
    norm === 'HOSPITAL' ||
    norm === 'REFERRAL_CLINIC' ||
    norm === 'REFERRAL_HOSPITAL' ||
    norm === 'CLINIC'
  ) {
    return 'HOSPITAL';
  }
  return 'PHARMACY';
}

export function getPartnerFacilityMeta(raw?: string | null): PartnerFacilityTypeOption {
  const canonical = normalizePartnerFacilityType(raw);
  return (
    PARTNER_FACILITY_TYPE_OPTIONS.find((o) => o.value === canonical) ||
    PARTNER_FACILITY_TYPE_OPTIONS[0]!
  );
}
