export interface ClinicianSpecialtyOption {
  value: 'General Practitioner' | 'Psychiatrist' | 'Counsellor' | 'Clinical Psychologist';
  label: string;
  regulatoryBody: 'MDCN' | 'CPCN/CASSON' | 'NACP/NPA';
  sectionTitle: string;
  licenseLabel: string;
  licensePlaceholder: string;
  certificateLabel: string;
  certificateDescription: string;
  isMentalHealth: boolean;
}

export const CLINICIAN_SPECIALTY_OPTIONS: ClinicianSpecialtyOption[] = [
  {
    value: 'General Practitioner',
    label: 'General Practitioner (MDCN)',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Practicing License Verification',
    licenseLabel: 'MDCN Folio / License Number',
    licensePlaceholder: 'e.g. MDCN/R/48291',
    certificateLabel: 'Annual MDCN Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Annual MDCN Practicing License so Operations can verify your medical standing.',
    isMentalHealth: false,
  },
  {
    value: 'Psychiatrist',
    label: 'Psychiatrist (MDCN)',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Psychiatry License Verification',
    licenseLabel: 'MDCN Practicing / Psychiatry Folio Number *',
    licensePlaceholder: 'e.g. MDCN/R/51042',
    certificateLabel: 'Annual MDCN Practicing & Psychiatry Specialist Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your active MDCN Annual Practicing Certificate & Fellowship documentation.',
    isMentalHealth: true,
  },
  {
    value: 'Counsellor',
    label: 'Counsellor (CPCN/CASSON)',
    regulatoryBody: 'CPCN/CASSON',
    sectionTitle: 'CPCN / CASSON Counselling Registration Verification',
    licenseLabel: 'CPCN / CASSON Registration Number *',
    licensePlaceholder: 'e.g. CASSON/REG/2041 or CPCN-1092',
    certificateLabel: 'CPCN / CASSON Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current CPCN or CASSON accreditation certificate for Admin compliance review.',
    isMentalHealth: true,
  },
  {
    value: 'Clinical Psychologist',
    label: 'Clinical Psychologist (NACP/NPA)',
    regulatoryBody: 'NACP/NPA',
    sectionTitle: 'NACP / NPA Clinical Psychology Registration Verification',
    licenseLabel: 'NACP / NPA Registration Number *',
    licensePlaceholder: 'e.g. NPA/CP/3318 or NACP-4490',
    certificateLabel: 'NACP / NPA Clinical Psychology Practicing Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Nigerian Association of Clinical Psychologists (NACP / NPA) practicing certificate.',
    isMentalHealth: true,
  },
];

export function getSpecialtyMeta(value?: string | null): ClinicianSpecialtyOption {
  const norm = (value || '').trim().toLowerCase();
  const [gp, psych, couns, clinPsych] = CLINICIAN_SPECIALTY_OPTIONS;
  const fallback: ClinicianSpecialtyOption = gp || {
    value: 'General Practitioner',
    label: 'General Practitioner (MDCN)',
    regulatoryBody: 'MDCN',
    sectionTitle: 'MDCN Practicing License Verification',
    licenseLabel: 'MDCN Folio / License Number *',
    licensePlaceholder: 'e.g. MDCN/R/48291',
    certificateLabel: 'Annual MDCN Practicing License Certificate (PDF, JPG, PNG) *',
    certificateDescription:
      'Upload your current Annual MDCN Practicing License so Operations can verify your medical standing.',
    isMentalHealth: false,
  };
  if (norm.includes('psychiatrist') && psych) return psych;
  if (norm.includes('counsel') && couns) return couns;
  if (norm.includes('psycholog') && clinPsych) return clinPsych;
  return fallback;
}

export function matchesClinicianSpecialty(
  doctorSpecialty?: string | null,
  selectedSpecialty?: ClinicianSpecialtyOption['value'] | string | null,
): boolean {
  if (!selectedSpecialty) return true;
  const targetMeta = getSpecialtyMeta(selectedSpecialty);
  const raw = (doctorSpecialty || '').trim().toLowerCase();
  if (!raw) {
    return targetMeta.value === 'General Practitioner';
  }
  if (targetMeta.value === 'General Practitioner') {
    return (
      raw.includes('general') ||
      raw.includes('family') ||
      raw.includes('gp') ||
      raw.includes('primary') ||
      raw.includes('internal') ||
      raw.includes('physician')
    );
  }
  if (targetMeta.value === 'Psychiatrist') {
    return raw.includes('psychiatr') || raw.includes('mental') || raw.includes('therap');
  }
  if (targetMeta.value === 'Counsellor') {
    return raw.includes('counsel') || raw.includes('therap') || raw.includes('mental');
  }
  if (targetMeta.value === 'Clinical Psychologist') {
    return raw.includes('psycholog') || raw.includes('therap') || raw.includes('mental');
  }
  return getSpecialtyMeta(doctorSpecialty).value === targetMeta.value;
}
