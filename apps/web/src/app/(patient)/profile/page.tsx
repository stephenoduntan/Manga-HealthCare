'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  NIGERIA_LOCATIONS,
  WarmSkeleton,
  EmptyStateCard,
} from '@manga/design-system';
import {
  User,
  Activity,
  AlertTriangle,
  HeartPulse,
  Pill,
  PhoneCall,
  CheckCircle2,
  ShieldCheck,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import {
  usePatientProfile,
  useServiceLocations,
  useUpdatePatientProfile,
} from '@manga/portal-core/hooks/use-portal-queries';
import { usePortalPreferences } from '@manga/portal-core/components/AppProviders';
import { PatientConsentForm } from '@manga/portal-core/components/patient/PatientConsentForm';
import { formatEditablePhone, getAuthSession, saveAuthSession } from '@manga/portal-core/lib/api-client';

type ProfileSectionKey =
  | 'personal'
  | 'vitals'
  | 'allergies'
  | 'chronic'
  | 'medications'
  | 'emergency'
  | 'consent';

const PROFILE_SECTIONS: Array<{
  key: ProfileSectionKey;
  title: string;
  subtitle: string;
}> = [
  { key: 'personal', title: 'Personal Data & Location', subtitle: 'Name, DOB, state & languages' },
  { key: 'vitals', title: 'Vitals, Blood & Genotype', subtitle: 'Blood group, genotype, BMI' },
  { key: 'allergies', title: 'Allergies', subtitle: 'Drug, food & environmental' },
  { key: 'chronic', title: 'Chronic Conditions', subtitle: 'Ongoing clinical history' },
  { key: 'medications', title: 'Medications & Surgeries', subtitle: 'Daily prescriptions & ops' },
  { key: 'emergency', title: 'Emergency Contact & Kin', subtitle: 'Emergency contact details' },
  { key: 'consent', title: 'NDPR & Telemedicine Consent', subtitle: 'Data privacy & clinical consent' },
];

interface AllergyEntry {
  substance: string;
  severity: 'MILD' | 'MODERATE' | 'SEVERE_ANAPHYLAXIS';
  reaction: string;
}

interface MedicationEntry {
  name: string;
  dosage: string;
  frequency: string;
}

interface SurgeryEntry {
  procedure: string;
  year: string;
  notes: string;
}

type HistoryDisclosureStatus = 'HAS_ITEMS' | 'NONE' | 'PREFER_NOT_TO_SAY';

function parseMedicationPayload(raw: unknown): {
  disclosure: HistoryDisclosureStatus;
  items: MedicationEntry[];
} {
  if (raw && !Array.isArray(raw) && typeof raw === 'object') {
    const obj = raw as { disclosure?: string; items?: unknown };
    const items = normalizeMedicationList(obj.items);
    if (obj.disclosure === 'NONE' || obj.disclosure === 'PREFER_NOT_TO_SAY') {
      return { disclosure: obj.disclosure, items: [] };
    }
    return { disclosure: 'HAS_ITEMS', items };
  }
  return { disclosure: 'HAS_ITEMS', items: normalizeMedicationList(raw) };
}

function parseSurgeryPayload(raw: unknown): {
  disclosure: HistoryDisclosureStatus;
  items: SurgeryEntry[];
} {
  if (raw && !Array.isArray(raw) && typeof raw === 'object') {
    const obj = raw as { disclosure?: string; items?: unknown };
    const items = normalizeSurgeryList(obj.items);
    if (obj.disclosure === 'NONE' || obj.disclosure === 'PREFER_NOT_TO_SAY') {
      return { disclosure: obj.disclosure, items: [] };
    }
    return { disclosure: 'HAS_ITEMS', items };
  }
  return { disclosure: 'HAS_ITEMS', items: normalizeSurgeryList(raw) };
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN'] as const;
const GENOTYPES = ['AA', 'AS', 'SS', 'AC', 'SC', 'UNKNOWN'] as const;
const LANGUAGES = ['English', 'Pidgin', 'Yoruba', 'Hausa', 'Igbo'] as const;
const CHRONIC_PRESETS = [
  'Hypertension',
  'Diabetes Type 1',
  'Diabetes Type 2',
  'Asthma',
  'Sickle Cell Disease',
  'Peptic Ulcer',
  'Migraine',
] as const;

function normalizeAllergyList(raw: unknown): AllergyEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry: any) => {
      if (typeof entry === 'string') {
        return {
          substance: entry,
          severity: 'MODERATE' as const,
          reaction: '',
        };
      }
      if (entry && typeof entry.substance === 'string') {
        const sev =
          entry.severity === 'MILD' || entry.severity === 'SEVERE_ANAPHYLAXIS'
            ? entry.severity
            : ('MODERATE' as const);
        return {
          substance: entry.substance,
          severity: sev,
          reaction: typeof entry.reaction === 'string' ? entry.reaction : '',
        };
      }
      return null;
    })
    .filter((x): x is AllergyEntry => Boolean(x && x.substance.trim()));
}

function normalizeMedicationList(raw: unknown): MedicationEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry: any) => {
      if (typeof entry === 'string') {
        return { name: entry, dosage: '', frequency: '' };
      }
      if (entry && typeof entry.name === 'string') {
        return {
          name: entry.name,
          dosage: typeof entry.dosage === 'string' ? entry.dosage : '',
          frequency: typeof entry.frequency === 'string' ? entry.frequency : '',
        };
      }
      return null;
    })
    .filter((x): x is MedicationEntry => Boolean(x && x.name.trim()));
}

function normalizeSurgeryList(raw: unknown): SurgeryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry: any) => {
      if (typeof entry === 'string') {
        return { procedure: entry, year: '', notes: '' };
      }
      if (entry && typeof entry.procedure === 'string') {
        return {
          procedure: entry.procedure,
          year: entry.year ? String(entry.year) : '',
          notes: typeof entry.notes === 'string' ? entry.notes : '',
        };
      }
      return null;
    })
    .filter((x): x is SurgeryEntry => Boolean(x && x.procedure.trim()));
}

export default function PatientProfileWizardPage() {
  const { data, isLoading, error } = usePatientProfile();
  const updateProfile = useUpdatePatientProfile();
  const { data: locData } = useServiceLocations(true);
  const { updateLocation } = usePortalPreferences();
  const [activeSection, setActiveSection] = useState<ProfileSectionKey>('personal');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const secParam = new URLSearchParams(window.location.search).get('section');
    if (
      secParam === 'personal' ||
      secParam === 'vitals' ||
      secParam === 'allergies' ||
      secParam === 'chronic' ||
      secParam === 'medications' ||
      secParam === 'emergency' ||
      secParam === 'consent'
    ) {
      setActiveSection(secParam);
    }
  }, []);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [biologicalSex, setBiologicalSex] = useState('PREFER_NOT_TO_SAY');
  const [bloodGroup, setBloodGroup] = useState('UNKNOWN');
  const [genotype, setGenotype] = useState('UNKNOWN');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [residentialState, setResidentialState] = useState('Lagos');
  const [residentialCity, setResidentialCity] = useState('Lagos');
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(['English']);

  const [noKnownAllergies, setNoKnownAllergies] = useState(false);
  const [drugAllergies, setDrugAllergies] = useState<AllergyEntry[]>([]);
  const [foodAllergies, setFoodAllergies] = useState<AllergyEntry[]>([]);
  const [envAllergies, setEnvAllergies] = useState<AllergyEntry[]>([]);

  const [chronicConditions, setChronicConditions] = useState<string[]>([]);
  const [customCondition, setCustomCondition] = useState('');

  const [medicationDisclosure, setMedicationDisclosure] =
    useState<HistoryDisclosureStatus>('HAS_ITEMS');
  const [medications, setMedications] = useState<MedicationEntry[]>([]);
  const [surgeryDisclosure, setSurgeryDisclosure] =
    useState<HistoryDisclosureStatus>('HAS_ITEMS');
  const [surgeries, setSurgeries] = useState<SurgeryEntry[]>([]);

  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelationship, setEmergencyRelationship] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!data) return;
    const p = data.profile || data;
    setFullName(data.name || '');
    setPhone(formatEditablePhone(data.phone));
    setDateOfBirth(
      p?.date_of_birth ? new Date(p.date_of_birth).toISOString().slice(0, 10) : '',
    );
    setBiologicalSex(p?.biological_sex || 'PREFER_NOT_TO_SAY');
    setBloodGroup(p?.blood_group || 'UNKNOWN');
    setGenotype(p?.genotype || 'UNKNOWN');
    setHeightCm(p?.height_cm ? String(p.height_cm) : '');
    setWeightKg(p?.weight_kg ? String(p.weight_kg) : '');

    const stateVal = p?.residential_state || data.location_state || 'Lagos';
    const cityVal = p?.residential_city || data.location_city || 'Lagos';
    setResidentialState(stateVal);
    setResidentialCity(cityVal);

    setPreferredLanguages(
      Array.isArray(p?.preferred_languages) && p.preferred_languages.length > 0
        ? p.preferred_languages
        : ['English'],
    );
    setNoKnownAllergies(Boolean(p?.no_known_allergies));
    setDrugAllergies(normalizeAllergyList(p?.drug_allergies));
    setFoodAllergies(normalizeAllergyList(p?.food_allergies));
    setEnvAllergies(normalizeAllergyList(p?.environmental_allergies));

    const existingConds = Array.isArray(p?.existing_conditions)
      ? p.existing_conditions.map((c: unknown) => String(c)).filter(Boolean)
      : [];
    setChronicConditions(existingConds);
    const parsedMeds = parseMedicationPayload(p?.current_medications);
    setMedicationDisclosure(parsedMeds.disclosure);
    setMedications(parsedMeds.items);
    const parsedSurgs = parseSurgeryPayload(p?.past_surgeries);
    setSurgeryDisclosure(parsedSurgs.disclosure);
    setSurgeries(parsedSurgs.items);

    const ec = p?.emergency_contact || {};
    setEmergencyName(ec?.name || '');
    setEmergencyRelationship(ec?.relationship || '');
    setEmergencyPhone(ec?.phone || '');
  }, [data]);

  const bmiValue = useMemo(() => {
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!h || !w || h < 30 || w < 1) return null;
    return (w / Math.pow(h / 100, 2)).toFixed(1);
  }, [heightCm, weightKg]);

  const completionReport = useMemo(() => {
    const checks = [
      { label: 'Full Name & Phone', done: Boolean(fullName.trim() && phone.trim()) },
      {
        label: 'Date of Birth & Sex',
        done: Boolean(dateOfBirth && biologicalSex !== 'PREFER_NOT_TO_SAY'),
      },
      {
        label: 'Blood Group & Genotype',
        done: bloodGroup !== 'UNKNOWN' && genotype !== 'UNKNOWN',
      },
      {
        label: 'Height & Weight',
        done: Boolean(Number(heightCm) > 0 && Number(weightKg) > 0),
      },
      {
        label: 'Allergies Documented',
        done:
          noKnownAllergies ||
          drugAllergies.length > 0 ||
          foodAllergies.length > 0 ||
          envAllergies.length > 0,
      },
      {
        label: 'Emergency Contact',
        done: Boolean(emergencyName.trim() && emergencyPhone.trim()),
      },
    ];
    const completed = checks.filter((c) => c.done).length;
    const pct = Math.round((completed / checks.length) * 100);
    const missing = checks.filter((c) => !c.done).map((c) => c.label);
    return { pct, missing };
  }, [
    fullName,
    phone,
    dateOfBirth,
    biologicalSex,
    bloodGroup,
    genotype,
    heightCm,
    weightKg,
    noKnownAllergies,
    drugAllergies,
    foodAllergies,
    envAllergies,
    emergencyName,
    emergencyPhone,
  ]);

  const availableLocations = useMemo(() => {
    const adminLocs = Array.isArray(locData?.locations) ? locData.locations : [];
    if (adminLocs.length > 0) {
      return adminLocs.map((l) => ({
        state: l.state,
        cities: l.cities && l.cities.length > 0 ? l.cities : [l.state],
        emergencyNumber:
          l.effective_emergency_number || locData?.general_emergency?.emergency_number || '112',
        ambulanceNumber:
          l.effective_ambulance_number || locData?.general_emergency?.ambulance_number || '767',
      }));
    }
    return NIGERIA_LOCATIONS.map((l) => ({
      state: l.state,
      cities: [...l.cities],
      emergencyNumber: '112',
      ambulanceNumber: '767',
    }));
  }, [locData]);

  const activeStateObj = useMemo(() => {
    return (
      availableLocations.find(
        (loc) => loc.state.toLowerCase() === (residentialState || '').toLowerCase(),
      ) || availableLocations[0]
    );
  }, [availableLocations, residentialState]);

  const toggleLanguage = (lang: string) => {
    setPreferredLanguages((prev) =>
      prev.includes(lang) ? (prev.length > 1 ? prev.filter((l) => l !== lang) : prev) : [...prev, lang],
    );
  };

  const toggleCondition = (cond: string) => {
    setChronicConditions((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond],
    );
  };

  const addCustomCondition = () => {
    const val = customCondition.trim();
    if (!val) return;
    if (!chronicConditions.includes(val)) {
      setChronicConditions((prev) => [...prev, val]);
    }
    setCustomCondition('');
  };

  const renderAllergyGroup = (
    title: string,
    list: AllergyEntry[],
    setter: React.Dispatch<React.SetStateAction<AllergyEntry[]>>,
    placeholder: string,
  ) => (
    <div className="p-4 rounded-lg bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-xs text-[#080331] uppercase tracking-wider">{title}</strong>
        <button
          type="button"
          onClick={() =>
            setter((prev) => [...prev, { substance: '', severity: 'MODERATE', reaction: '' }])
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4865ff] hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Item</span>
        </button>
      </div>

      {list.length === 0 ? (
        <p className="text-xs text-[#747679]">None listed in this category.</p>
      ) : (
        <div className="space-y-2">
          {list.map((entry, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={entry.substance}
                onChange={(e) =>
                  setter((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, substance: e.target.value } : row)),
                  )
                }
                placeholder={placeholder}
                className="sm:col-span-5 text-xs border border-neutral-200 rounded-xl px-3 py-2 bg-white"
              />
              <select
                value={entry.severity}
                onChange={(e) =>
                  setter((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, severity: e.target.value as AllergyEntry['severity'] } : row,
                    ),
                  )
                }
                className="sm:col-span-3 text-xs border border-neutral-200 rounded-xl px-2.5 py-2 bg-white"
              >
                <option value="MILD">Mild</option>
                <option value="MODERATE">Moderate</option>
                <option value="SEVERE_ANAPHYLAXIS">Severe / Anaphylaxis</option>
              </select>
              <input
                type="text"
                value={entry.reaction}
                onChange={(e) =>
                  setter((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, reaction: e.target.value } : row)),
                  )
                }
                placeholder="Reaction (e.g. Rash, Swelling)"
                className="sm:col-span-3 text-xs border border-neutral-200 rounded-xl px-3 py-2 bg-white"
              />
              <button
                type="button"
                onClick={() => setter((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Remove allergy"
                className="sm:col-span-1 text-[#ff643b] hover:bg-[#ffede8] p-2 rounded-lg justify-self-end"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);

    try {
      const payload = {
        full_name: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        date_of_birth: dateOfBirth || undefined,
        biological_sex: biologicalSex,
        blood_group: bloodGroup,
        genotype,
        height_cm: heightCm ? Number(heightCm) : undefined,
        weight_kg: weightKg ? Number(weightKg) : undefined,
        residential_state: residentialState,
        residential_city: residentialCity,
        preferred_languages: preferredLanguages,
        no_known_allergies: noKnownAllergies,
        drug_allergies: noKnownAllergies
          ? []
          : drugAllergies.filter((a) => a.substance.trim()),
        food_allergies: noKnownAllergies
          ? []
          : foodAllergies.filter((a) => a.substance.trim()),
        environmental_allergies: noKnownAllergies
          ? []
          : envAllergies.filter((a) => a.substance.trim()),
        existing_conditions: chronicConditions,
        current_medications: {
          disclosure: medicationDisclosure,
          items:
            medicationDisclosure === 'HAS_ITEMS'
              ? medications.filter((m) => m.name.trim())
              : [],
        },
        past_surgeries: {
          disclosure: surgeryDisclosure,
          items:
            surgeryDisclosure === 'HAS_ITEMS'
              ? surgeries.filter((s) => s.procedure.trim())
              : [],
        },
        emergency_contact:
          emergencyName.trim() || emergencyPhone.trim()
            ? {
                name: emergencyName.trim(),
                relationship: emergencyRelationship.trim(),
                phone: emergencyPhone.trim(),
              }
            : undefined,
      };

      await updateProfile.mutateAsync(payload);
      await updateLocation({ state: residentialState, city: residentialCity });

      const session = getAuthSession();
      if (session?.user && (fullName.trim() || phone.trim())) {
        saveAuthSession({
          ...session,
          user: {
            ...session.user,
            ...(fullName.trim() ? { name: fullName.trim() } : {}),
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            location_state: residentialState,
            location_city: residentialCity,
          },
        });
      }

      setSaveFeedback({
        type: 'success',
        message: 'Comprehensive Medical Bio-Data saved securely under NDPR encryption.',
      });
    } catch (err: any) {
      setSaveFeedback({
        type: 'error',
        message: err?.message || 'Unable to save medical profile right now.',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <WarmSkeleton variant="cards" count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyStateCard
        title="Unable to load Medical Bio-Data"
        description={(error as Error).message}
        actionLabel="Return to Dashboard"
        actionHref="/home"
      />
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Completion Bar */}
      <div className="space-y-4">
        <div className="flex flex-col items-start justify-between gap-8">
          <div>
            {/* <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
              Patient Health Profile • {data?.public_id || 'Verified Account'}
            </span> */}
            <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
              Comprehensive Medical Bio-Data
            </h1>
            <p className="text-xs sm:text-sm text-[#747679] mt-1">
              Keep your blood group, genotype, categorized allergies, medications, and emergency contact up to date so attending doctors see safe clinical context automatically.
            </p>
          </div>
          <Link
            href="/records"
            className="text-xs font-semibold text-[#4865ff] hover:underline shrink-0"
          >
            View Clinical Records →
          </Link>
        </div>

        <div className="p-4 rounded-lg bg-[#f8f3eb]/70 border border-[#efeeeb] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#080331]">Bio-Data Completion</span>
            <span className="font-mono font-bold text-[#0f3e17]">{completionReport.pct}%</span>
          </div>
          <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-[#efeeeb]">
            <div
              className="h-full bg-[#0a3922] transition-all duration-300"
              style={{ width: `${completionReport.pct}%` }}
            />
          </div>
          {completionReport.missing.length > 0 && (
            <p className="text-[11px] text-[#747679]">
              Missing sections: {completionReport.missing.join(' • ')}
            </p>
          )}
        </div>
      </div>

      {saveFeedback && (
        <div
          className={`p-4 rounded-lg border text-xs flex items-center gap-2 ${
            saveFeedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{saveFeedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mini Side Navigation */}
        <aside
          aria-label="Health Profile Sections"
          className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl p-3 border border-[#efeeeb] shadow-xs lg:sticky lg:top-20"
        >
          {/* <div className="px-3 py-2 border-b border-[#efeeeb] mb-2 hidden lg:block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#747679]">
              Health Profile Sections
            </span>
          </div> */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {PROFILE_SECTIONS.map((sec, idx) => {
              const isActive = activeSection === sec.key;
              const isDone =
                (sec.key === 'personal' && Boolean(fullName.trim() && phone.trim() && dateOfBirth)) ||
                (sec.key === 'vitals' && bloodGroup !== 'UNKNOWN' && genotype !== 'UNKNOWN') ||
                (sec.key === 'allergies' &&
                  (noKnownAllergies ||
                    drugAllergies.length > 0 ||
                    foodAllergies.length > 0 ||
                    envAllergies.length > 0)) ||
                (sec.key === 'chronic' && chronicConditions.length > 0) ||
                (sec.key === 'medications' &&
                  (medicationDisclosure !== 'HAS_ITEMS' || medications.length > 0) &&
                  (surgeryDisclosure !== 'HAS_ITEMS' || surgeries.length > 0)) ||
                (sec.key === 'emergency' &&
                  Boolean(emergencyName.trim() && emergencyPhone.trim())) ||
                (sec.key === 'consent' &&
                  Boolean(data?.ndpr_consent && data?.telemedicine_consent));

              const Icon =
                sec.key === 'personal'
                  ? User
                  : sec.key === 'vitals'
                  ? Activity
                  : sec.key === 'allergies'
                  ? AlertTriangle
                  : sec.key === 'chronic'
                  ? HeartPulse
                  : sec.key === 'medications'
                  ? Pill
                  : PhoneCall;

              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition border ${
                    isActive
                      ? 'bg-[#0a3922] text-white border-[#0a3922] shadow-xs'
                      : 'bg-transparent text-[#080331] border-transparent hover:bg-[#f8f3eb]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#e1f4df]' : 'text-[#0a3922]'
                      }`}
                    /> */}
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block truncate">
                        {/* {idx + 1}.  */}
                        {sec.title}
                      </span>
                      <span
                        className={`text-[10px] hidden lg:block truncate ${
                          isActive ? 'text-[#cfe7d3]' : 'text-[#747679]'
                        }`}
                      >
                        {sec.subtitle}
                      </span>
                    </div>
                  </div>
                  {isDone && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#31ce01]' : 'text-[#0f3e17]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {activeSection === 'consent' ? (
            <div className="space-y-6">
              <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0a3922]" />
                    <h2 className="font-serif text-xl text-[#080331]">
                      NDPR &amp; Telemedicine Consent Statement
                    </h2>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      data?.ndpr_consent && data?.telemedicine_consent
                        ? 'bg-[#e1f4df] text-[#0f3e17]'
                        : 'bg-[#ffede8] text-[#ff643b]'
                    }`}
                  >
                    {data?.ndpr_consent && data?.telemedicine_consent
                      ? 'Consent Accepted'
                      : 'Action Required Before Booking'}
                  </span>
                </div>

                <PatientConsentForm
                  agreeLabel="I Agree & Save Consent"
                  isAlreadyConsented={Boolean(data?.ndpr_consent && data?.telemedicine_consent)}
                  consentAcceptedAt={data?.consent_accepted_at}
                  onConsented={() =>
                    setSaveFeedback({
                      type: 'success',
                      message:
                        'NDPR & Telemedicine Consent accepted and saved to your medical profile.',
                    })
                  }
                />
              </section>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#efeeeb] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSection('emergency')}
                  className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="text-xs text-[#747679]">
                  Section 7 of 7 • Legal &amp; NDPR Consent
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
          {/* Section 1: Personal Bio-Data */}
          {activeSection === 'personal' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <User className="w-4 h-4 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331]">Personal Bio-Data &amp; Location</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#080331] mb-1">Full Legal Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 000 0000"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Biological Sex</label>
              <select
                value={biologicalSex}
                onChange={(e) => setBiologicalSex(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">
                Residential State
              </label>
              <select
                value={residentialState}
                onChange={(e) => {
                  const next = e.target.value;
                  setResidentialState(next);
                  const found = availableLocations.find((s) => s.state === next);
                  if (found && found.cities.length > 0) setResidentialCity(found.cities[0] ?? next);
                }}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {availableLocations.map((loc) => (
                  <option key={loc.state} value={loc.state}>
                    {loc.state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">City / LGA</label>
              <select
                value={residentialCity}
                onChange={(e) => setResidentialCity(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {(activeStateObj?.cities || [residentialState]).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeStateObj && (
            <div className="p-3.5 rounded-xl bg-[#f8f3eb]/70 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#080331]">
                <MapPin className="w-3.5 h-3.5 text-[#ff643b]" />
                <span>
                  Emergency Dispatch ({activeStateObj.state}):{' '}
                  <strong className="font-mono">{activeStateObj.emergencyNumber}</strong> •
                  Ambulance:{' '}
                  <strong className="font-mono">{activeStateObj.ambulanceNumber}</strong>
                </span>
              </span>
            </div>
          )}

          <div className="pt-1">
            <span className="block text-xs font-semibold text-[#080331] mb-2">
              Preferred Consultation Languages
            </span>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleLanguage(lang)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                    preferredLanguages.includes(lang)
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
            </section>
          )}

          {/* Section 2: Vitals & Clinical Identifiers */}
          {activeSection === 'vitals' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0a3922]" />
              <h2 className="font-serif text-xl text-[#080331]">
                Vitals, Blood Group &amp; Genotype
              </h2>
            </div>
            {bmiValue && (
              <span className="bg-[#e1f4df] text-[#0f3e17] px-3 py-1 rounded-full text-xs font-semibold">
                Calculated BMI: {bmiValue} kg/m²
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#080331] mb-1">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Genotype</label>
              <select
                value={genotype}
                onChange={(e) => setGenotype(e.target.value)}
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white"
              >
                {GENOTYPES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Height (cm)</label>
              <input
                type="number"
                min={30}
                max={260}
                step="0.1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="e.g. 172"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#080331] mb-1">Weight (kg)</label>
              <input
                type="number"
                min={1}
                max={400}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 68"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
          </div>
            </section>
          )}

          {/* Section 3: Categorized Allergies */}
          {activeSection === 'allergies' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#ff643b]" />
              <h2 className="font-serif text-xl text-[#080331]">Categorized Allergies</h2>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#080331] cursor-pointer bg-[#f8f3eb] px-3 py-1.5 rounded-full border border-[#efeeeb]">
              <input
                type="checkbox"
                checked={noKnownAllergies}
                onChange={(e) => setNoKnownAllergies(e.target.checked)}
                className="accent-[#0a3922]"
              />
              <span>No Known Allergies (NKA)</span>
            </label>
          </div>

          {noKnownAllergies ? (
            <div className="p-4 rounded-lg bg-[#e1f4df]/70 border border-[#b1dbb8] text-xs text-[#0f3e17]">
              Confirmed: No known drug, food, or environmental allergies. Uncheck NKA above if you need to declare an allergy.
            </div>
          ) : (
            <div className="space-y-4">
              {renderAllergyGroup(
                'Drug Allergies (Critical for E-Prescribing)',
                drugAllergies,
                setDrugAllergies,
                'e.g. Penicillin, Sulfa, Ibuprofen',
              )}
              {renderAllergyGroup(
                'Food Allergies',
                foodAllergies,
                setFoodAllergies,
                'e.g. Peanuts, Shellfish, Dairy',
              )}
              {renderAllergyGroup(
                'Environmental & Other Allergies',
                envAllergies,
                setEnvAllergies,
                'e.g. Dust Mites, Pollen, Latex',
              )}
            </div>
          )}
            </section>
          )}

          {/* Section 4: Chronic Conditions */}
          {activeSection === 'chronic' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <HeartPulse className="w-4 h-4 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331]">Chronic Medical Conditions</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHRONIC_PRESETS.map((cond) => (
              <button
                key={cond}
                type="button"
                onClick={() => toggleCondition(cond)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                  chronicConditions.includes(cond)
                    ? 'bg-[#0a3922] text-white border-[#0a3922]'
                    : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200'
                }`}
              >
                {cond}
              </button>
            ))}
          </div>

          {chronicConditions.filter((c) => !(CHRONIC_PRESETS as readonly string[]).includes(c))
            .length > 0 && (
            <div className="flex flex-wrap gap-2">
              {chronicConditions
                .filter((c) => !(CHRONIC_PRESETS as readonly string[]).includes(c))
                .map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => toggleCondition(cond)}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[#4865ff] text-white"
                  >
                    {cond} ×
                  </button>
                ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={customCondition}
              onChange={(e) => setCustomCondition(e.target.value)}
              placeholder="Add another chronic condition..."
              className="flex-1 text-xs border border-neutral-200 rounded-xl px-3 py-2 bg-[#f8f3eb]/20"
            />
            <button
              type="button"
              onClick={addCustomCondition}
              className="px-4 py-2 rounded-xl bg-[#f8f3eb] border border-neutral-200 text-xs font-semibold text-[#080331]"
            >
              Add Tag
            </button>
          </div>
            </section>
          )}

          {/* Section 5: Current Medications & Surgical History */}
          {activeSection === 'medications' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-5">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <Pill className="w-4 h-4 text-[#0a3922]" />
            <h2 className="font-serif text-xl text-[#080331]">
              Current Medications &amp; Surgical History
            </h2>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-xs uppercase tracking-wider text-[#080331]">
                Active Medications
              </strong>
              {medicationDisclosure === 'HAS_ITEMS' && (
                <button
                  type="button"
                  onClick={() =>
                    setMedications((prev) => [...prev, { name: '', dosage: '', frequency: '' }])
                  }
                  className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Medication</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'HAS_ITEMS', label: 'I take active medication(s)' },
                  { value: 'NONE', label: 'No active medications' },
                  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to reveal' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMedicationDisclosure(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    medicationDisclosure === opt.value
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200 hover:bg-[#f8f3eb]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {medicationDisclosure === 'NONE' ? (
              <div className="p-3.5 rounded-xl bg-[#e1f4df]/60 border border-[#b1dbb8] text-xs text-[#0f3e17]">
                Confirmed: You have selected that you do not currently take any active daily medications.
              </div>
            ) : medicationDisclosure === 'PREFER_NOT_TO_SAY' ? (
              <div className="p-3.5 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] text-xs text-[#5a5c63]">
                Privacy preference noted: You prefer not to disclose active medications on your profile. Attending clinicians will still verify medication safety verbally if clinically relevant.
              </div>
            ) : medications.length === 0 ? (
              <p className="text-xs text-[#747679]">
                Click &ldquo;Add Medication&rdquo; above or select &ldquo;No active medications&rdquo;.
              </p>
            ) : (
              medications.map((med, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={med.name}
                    onChange={(e) =>
                      setMedications((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, name: e.target.value } : m)),
                      )
                    }
                    placeholder="Medication name"
                    className="sm:col-span-5 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    value={med.dosage}
                    onChange={(e) =>
                      setMedications((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, dosage: e.target.value } : m)),
                      )
                    }
                    placeholder="Dosage (e.g. 5mg)"
                    className="sm:col-span-3 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    value={med.frequency}
                    onChange={(e) =>
                      setMedications((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, frequency: e.target.value } : m)),
                      )
                    }
                    placeholder="Frequency (e.g. OD)"
                    className="sm:col-span-3 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => setMedications((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 text-[#ff643b] p-2 justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-neutral-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-xs uppercase tracking-wider text-[#080331]">
                Past Surgeries &amp; Hospitalizations
              </strong>
              {surgeryDisclosure === 'HAS_ITEMS' && (
                <button
                  type="button"
                  onClick={() =>
                    setSurgeries((prev) => [...prev, { procedure: '', year: '', notes: '' }])
                  }
                  className="text-xs font-semibold text-[#4865ff] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Entry</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'HAS_ITEMS', label: 'I have past surgeries / hospitalizations' },
                  { value: 'NONE', label: 'No past surgeries or hospitalizations' },
                  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to reveal' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSurgeryDisclosure(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    surgeryDisclosure === opt.value
                      ? 'bg-[#0a3922] text-white border-[#0a3922]'
                      : 'bg-[#f8f3eb]/60 text-[#080331] border-neutral-200 hover:bg-[#f8f3eb]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {surgeryDisclosure === 'NONE' ? (
              <div className="p-3.5 rounded-xl bg-[#e1f4df]/60 border border-[#b1dbb8] text-xs text-[#0f3e17]">
                Confirmed: You have selected that you have no prior surgeries or hospitalizations.
              </div>
            ) : surgeryDisclosure === 'PREFER_NOT_TO_SAY' ? (
              <div className="p-3.5 rounded-xl bg-[#f8f3eb] border border-[#efeeeb] text-xs text-[#5a5c63]">
                Privacy preference noted: You prefer not to disclose surgical or hospitalization history on your profile.
              </div>
            ) : surgeries.length === 0 ? (
              <p className="text-xs text-[#747679]">
                Click &ldquo;Add Entry&rdquo; above or select &ldquo;No past surgeries or hospitalizations&rdquo;.
              </p>
            ) : (
              surgeries.map((surg, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={surg.procedure}
                    onChange={(e) =>
                      setSurgeries((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, procedure: e.target.value } : s)),
                      )
                    }
                    placeholder="Procedure or hospitalization"
                    className="sm:col-span-5 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    value={surg.year}
                    onChange={(e) =>
                      setSurgeries((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, year: e.target.value } : s)),
                      )
                    }
                    placeholder="Year (e.g. 2021)"
                    className="sm:col-span-2 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    value={surg.notes}
                    onChange={(e) =>
                      setSurgeries((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, notes: e.target.value } : s)),
                      )
                    }
                    placeholder="Clinical notes / complications"
                    className="sm:col-span-4 text-xs border border-neutral-200 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => setSurgeries((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 text-[#ff643b] p-2 justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
            </section>
          )}

          {/* Section 6: Emergency Contact & NDPR Consent */}
          {activeSection === 'emergency' && (
            <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
            <PhoneCall className="w-4 h-4 text-[#ff643b]" />
            <h2 className="font-serif text-xl text-[#080331]">
              Emergency Contact &amp; NDPR Consent
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#080331] mb-1">Contact Full Name</label>
              <input
                type="text"
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                placeholder="Next of kin name"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#080331] mb-1">Relationship</label>
              <input
                type="text"
                value={emergencyRelationship}
                onChange={(e) => setEmergencyRelationship(e.target.value)}
                placeholder="e.g. Spouse, Sibling, Parent"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#080331] mb-1">Phone Number</label>
              <input
                type="tel"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="+2348000000000"
                className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-[#f8f3eb]/20"
              />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#ebf0f8] border border-[#4865ff]/20 text-xs flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#4865ff] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#080331] block">NDPR Clinical Data Protection</strong>
              <span className="text-[#747679]">
                {data?.consent_accepted_at
                  ? `Telemedicine & NDPR consent recorded on ${new Date(
                      data.consent_accepted_at,
                    ).toLocaleString()}.`
                  : 'Telemedicine & NDPR consent status is verified against your active registration record.'}
              </span>
            </div>
          </div>
            </section>
          )}

          {/* Persistent Section Stepper & Save Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#efeeeb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(() => {
                const currentIdx = PROFILE_SECTIONS.findIndex((s) => s.key === activeSection);
                const prevSec = currentIdx > 0 ? PROFILE_SECTIONS[currentIdx - 1] : null;
                const nextSec =
                  currentIdx < PROFILE_SECTIONS.length - 1
                    ? PROFILE_SECTIONS[currentIdx + 1]
                    : null;
                return (
                  <>
                    <button
                      type="button"
                      disabled={!prevSec}
                      onClick={() => prevSec && setActiveSection(prevSec.key)}
                      className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={!nextSec}
                      onClick={() => nextSec && setActiveSection(nextSec.key)}
                      className="px-3.5 py-2 rounded-full border border-[#efeeeb] bg-[#f8f3eb]/60 text-xs font-semibold text-[#080331] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                );
              })()}
            </div>

            <button
              type="submit"
              disabled={updateProfile.isPending}
              className="bg-[#ff643b] text-white px-7 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:brightness-110 transition shadow-xs disabled:opacity-60"
            >
              {updateProfile.isPending ? 'Saving Bio-Data...' : 'Save Bio-Data'}
            </button>
          </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
