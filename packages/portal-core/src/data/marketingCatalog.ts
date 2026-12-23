import type React from 'react';
import type { PortalSurface } from '@manga/portal-core/lib/domains';
import {
  Compass,
  Headset,
  HelpCircle,
  Info,
  MessageCircle,
  Newspaper,
} from 'lucide-react';

export type MarketingFeatureSurface = 'marketing' | 'doctor' | 'partner';

export interface FeatureStep {
  step: string;
  title: string;
  description: string;
}

export interface FeatureFaq {
  question: string;
  answer: string;
}

export interface FeatureCatalogItem {
  slug: string;
  surface: MarketingFeatureSurface;
  badge: string;
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  problemSolved: string;
  experienceContribution: string;
  highlights: Array<{
    title: string;
    detail: string;
  }>;
  howItWorksSteps: FeatureStep[];
  keyBenefits: string[];
  faqs: FeatureFaq[];
  cta: {
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
}

export type SpecialtyCategory = 'clinician' | 'partner';

export interface SpecialtyCatalogItem {
  slug: string;
  category: SpecialtyCategory;
  title: string;
  shortTitle: string;
  badge: string;
  regulatoryBody: string;
  careMode: string;
  pricingNote: string;
  tagline: string;
  summary: string;
  conditionsOrServices: string[];
  howItWorksForPatients: string[];
  requirementsForProviders: string[];
  experienceContribution: string;
  faqs: FeatureFaq[];
}

export const PATIENT_FEATURES: FeatureCatalogItem[] = [
  {
    slug: 'emergency-triage',
    surface: 'marketing',
    badge: 'Safety Gate',
    title: '8-Symptom Emergency Triage Gate',
    shortTitle: 'Emergency Triage Gate',
    tagline:
      'Mandatory red-flag screening runs before checkout so acute emergencies go straight to real-world hospital care.',
    summary:
      'Before entering the Instant Lobby or confirming a calendar booking, every patient completes a fast 8-point emergency red-flag check covering chest pain, breathing distress, stroke signs, uncontrolled bleeding, seizures, severe allergic swelling, self-harm crisis, and severe pregnancy pain.',
    problemSolved:
      'Remote video consultations cannot stabilize life-threatening emergencies. Without a hard pre-payment screen, distressed patients lose critical minutes waiting in a digital queue.',
    experienceContribution:
      'Protects patient safety ahead of revenue: if any red flag triggers, booking halts at ₦0, surfaces one-tap 112 / 767 ambulance dialers and nearest State emergency lines, logs to emergency_redirect_log, and keeps emergency phone access pinned persistently across screens.',
    highlights: [
      {
        title: '8 Fixed Red-Flag Checks + Clarifying Prompt',
        detail:
          'Covers cardiovascular, respiratory, neurological, bleeding, anaphylaxis, self-harm, and obstetric crises, plus a clarifying question if free-text pain notes are ambiguous.',
      },
      {
        title: 'Zero Charge on Redirect',
        detail:
          'Screening executes prior to Paystack or Flutterwave checkout—flagged patients are never billed for an unsafe consultation.',
      },
      {
        title: 'State-Aware 112 & 767 Dialers',
        detail:
          'Uses Admin-configured State emergency and ambulance numbers alongside national 112 / Lagos 767 tap-to-call buttons.',
      },
      {
        title: 'Persistent Emergency Safety Bar',
        detail:
          'Even after dismissing a triage notice, patients keep one-tap access to emergency ambulance numbers anywhere inside the portal.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Choose Instant Lobby or Scheduled Slot',
        description:
          'Select whether you need immediate GP help or a scheduled calendar consultation with a doctor or therapist.',
      },
      {
        step: '02',
        title: 'Complete the 8-Point Checklist',
        description:
          'Tap any active emergency symptom or confirm none of the 8 acute symptoms apply before checkout unlocks.',
      },
      {
        step: '03',
        title: 'Safe Continuation or Immediate 112 Handoff',
        description:
          'Cleared visits proceed straight to checkout; flagged emergencies halt booking cleanly with instant emergency numbers.',
      },
    ],
    keyBenefits: [
      'Mandatory safety check before payment—no exceptions.',
      'Ambiguous pain complaints prompt a clarifying safety question.',
      'Logs every halt to emergency_redirect_log for clinical governance.',
      'Zero penalty or checkout deduction if triage prevents remote care.',
    ],
    faqs: [
      {
        question: 'Will I be charged if I select an emergency red-flag symptom?',
        answer:
          'No. Emergency triage always completes before Paystack or Flutterwave payment is initiated, so halted bookings incur ₦0.',
      },
      {
        question: 'What if I mistakenly check a symptom or want emergency help immediately?',
        answer:
          'If you have genuine chest pain, breathing distress, stroke signs, or severe bleeding, tap Call 112 immediately. You can also review or restart triage once clinically safe.',
      },
    ],
    cta: {
      primaryLabel: 'Start Screening',
      primaryHref: '/auth?flow=signup&intent=instant',
      secondaryLabel: 'See How Care Works',
      secondaryHref: '/how-it-works',
    },
  },
  {
    slug: 'instant-and-scheduled-care',
    surface: 'marketing',
    badge: 'Two Care Modes',
    title: 'Instant Lobby & Scheduled Calendar Slots',
    shortTitle: 'Instant Lobby & Booking',
    tagline:
      'Enter the live GP waiting room now or search doctors, psychiatrists, counsellors, and psychologists by live weekly availability.',
    summary:
      'Everyday fevers, malaria symptoms, and UTIs shouldn’t wait days, while mental health therapy deserves unhurried, protected 45-minute sessions. Manga Healthcare supports both flows cleanly under one browser portal.',
    problemSolved:
      'Eliminates clinic travel and waiting-room uncertainty while ensuring mental health specialists are never rushed through drop-in queues.',
    experienceContribution:
      'Gives you real-time queue transparency ("Talk to Doctor Now") synced with active clinicians—or lets you filter clinicians by specialty, pick available dates on a live calendar, and receive 45-minute and 5-minute reminders.',
    highlights: [
      {
        title: 'Live Waiting Queue Transparency',
        detail:
          'See active lobby wait length and estimated wait minutes synced directly from live platform operations before joining.',
      },
      {
        title: 'Protected Therapy & Psych Slots',
        detail:
          'Psychiatrists, Counsellors, and Clinical Psychologists operate strictly on scheduled calendar slots for uninterrupted 45-minute continuity.',
      },
      {
        title: 'Automated 45m & 5m Reminders',
        detail:
          'Both email and push reminders notify you 45 minutes and 5 minutes ahead of scheduled appointments, with seamless in-portal rescheduling.',
      },
      {
        title: 'Attendance & Grace Protections',
        detail:
          'Scheduled rooms stay active for a 1-hour grace window past allotted time, with automatic fairness protections if someone misses a session.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Pick Instant GP or Browse Specialties',
        description:
          'Select "Talk to Doctor Now" for acute general care or filter verified clinicians by specialty for scheduled bookings.',
      },
      {
        step: '02',
        title: 'Pick Open Dates (Blocked Dates Hidden)',
        description:
          'Available dates reflect each clinician’s weekly schedule and block-out dates in real time.',
      },
      {
        step: '03',
        title: 'Enter Room at Scheduled Window',
        description:
          'Rooms unlock cleanly at your booked date and time (or immediately upon GP claim in the Instant Lobby).',
      },
    ],
    keyBenefits: [
      'Real-time Instant Lobby count and wait time accuracy.',
      'Reschedule or cancel upcoming appointments inside your Consultations hub.',
      'Clinician blocked dates and paused availability automatically respected.',
      '45-minute and 5-minute reminders delivered before every scheduled visit.',
    ],
    faqs: [
      {
        question: 'Why cannot I use Talk to Doctor Now for Psychiatry or Therapy?',
        answer:
          'Mental health consultations require dedicated 45-minute calendar blocks, preparation, and clinician continuity. Scheduled slots protect quality of care.',
      },
      {
        question: 'Can I enter my scheduled consultation room earlier than the booked time?',
        answer:
          'Scheduled rooms stay locked until your booked window begins so the clinician can complete prior appointments safely without interruptions.',
      },
    ],
    cta: {
      primaryLabel: 'Talk to a Doctor Now',
      primaryHref: '/auth?flow=signup&intent=instant',
      secondaryLabel: 'Browse Available Specialties',
      secondaryHref: '/specialties',
    },
  },
  {
    slug: 'medical-biodata-vault',
    surface: 'marketing',
    badge: 'Structured Clinical Intake',
    title: 'Portable Medical Bio-Data Vault',
    shortTitle: 'Medical Bio-Data Vault',
    tagline:
      'Record your blood group, genotype, chronic conditions, medications, and categorized allergies once—surfaced safely in every session.',
    summary:
      'Stop repeating critical medical history from scratch. Your structured Health Profile captures bio-data, residential State for emergency lines, chronic diagnoses, surgical history, active prescriptions, and categorized Drug, Food, and Environmental allergies.',
    problemSolved:
      'Patients often forget exact medication dosages or critical penicillin/sulfa allergies when sick, increasing prescribing risk during fast consultations.',
    experienceContribution:
      'Clinicians automatically see severe allergies pinned inside their consultation screen the moment your room starts, backed by explicit NDPA / NDPR consent capture.',
    highlights: [
      {
        title: 'Blood Group & Genotype',
        detail:
          'Capture O+, A+, B+, AB+ (and Rh-negative types) alongside AA, AS, SS, or AC genotype cleanly in your profile.',
      },
      {
        title: 'Categorized Allergy Severity',
        detail:
          'Separate Drug, Food, and Environmental allergies tagged with Mild, Moderate, or Severe/Anaphylaxis severity levels.',
      },
      {
        title: 'Conditions, Meds & Surgeries',
        detail:
          'Log hypertension, diabetes, asthma, sickle cell, ulcer, or select "None" / "Prefer not to reveal" cleanly where appropriate.',
      },
      {
        title: 'NDPR Consent Section',
        detail:
          'Review and manage your explicit Nigeria Data Protection Regulation & Telemedicine consent anytime from Profile Details.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Guided Profile Wizard',
        description:
          'Navigate cleanly across Identity & Location, Vitals/Genotype, Chronic Conditions, Allergies, Medications & Surgeries, and NDPR Consent.',
      },
      {
        step: '02',
        title: 'Automatic Clinician Surface',
        description:
          'Once consented, consulting clinicians inspect allergies and medications inside their encounter sidebar automatically.',
      },
      {
        step: '03',
        title: 'Continuous Record Timeline',
        description:
          'Update changes anytime in Profile Details so every follow-up visit stays current.',
      },
    ],
    keyBenefits: [
      'Prevents dangerous drug interactions by highlighting Severe allergies automatically.',
      'Stores preferred consultation languages (English, Yoruba, Igbo, Hausa, Pidgin).',
      'Supports explicit "None" or privacy-respecting disclosure toggles on medication/surgery history.',
      'Backed by NDPA / NDPR audit logging on every authorized read.',
    ],
    faqs: [
      {
        question: 'Can I complete my booking first and update full bio-data or NDPR consent cleanly in flow?',
        answer:
          'You can browse and manage your profile progressively anytime, while explicit NDPR & Telemedicine consent is confirmed before completing a consultation booking.',
      },
      {
        question: 'Who can view my detailed Health Profile?',
        answer:
          'Only consulting clinicians actively treating you (with every access logged to audit_log). Retail pharmacies and labs only view your prescriptions or test requests.',
      },
    ],
    cta: {
      primaryLabel: 'Create Your Health Profile',
      primaryHref: '/auth?flow=signup',
      secondaryLabel: 'Explore Products',
      secondaryHref: '/features',
    },
  },
  {
    slug: 'multi-modal-consultations',
    surface: 'marketing',
    badge: '3G-Resilient Care Room',
    title: 'Video, Audio & 3G Chat + Clinical Photo Uploads',
    shortTitle: 'Video, Audio & Chat Rooms',
    tagline:
      'Consult directly in any browser over HD video, switch seamlessly to voice or text chat on slow data, and attach rash or lab photos.',
    summary:
      'Telemedicine in Nigeria must handle patchy 3G networks without disconnecting patients. Manga Healthcare rooms combine browser-based video, lightweight voice audio, real-time WebSocket chat, and encrypted image uploads inside one calm encounter.',
    problemSolved:
      'Video-only telehealth apps freeze or fail mid-sentence when mobile network signal fluctuates, forcing patients to forfeit paid appointments.',
    experienceContribution:
      'Keeps every consultation moving reliably from greeting to prescription—whether on high-speed fiber or low-bandwidth 3G—complete with 10m, 5m, and 30s closing prompts.',
    highlights: [
      {
        title: 'Zero App Download Required',
        detail:
          'Runs cleanly in Chrome, Safari, Edge, and mobile browsers with camera/mic controls and instant chat.',
      },
      {
        title: 'Seamless Video ↔ Audio ↔ Chat',
        detail:
          'Start face-to-face on video or continue cleanly over Audio or encrypted Text Chat if bandwidth drops.',
      },
      {
        title: 'Clinical Photo & Slip Uploads',
        detail:
          'Snap and attach skin rash photos, eye redness, or prior paper test slips directly inside the session.',
      },
      {
        title: 'Closing Alerts & Follow-Up Prompt',
        detail:
          'Built-in countdown warnings at 10m, 5m, and 30s help wrap up cleanly, followed by a 1-tap follow-up booking prompt.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Join Directly From Browser',
        description:
          'Click into your active consultation room at your booked window or as soon as a GP claims your Instant Lobby request.',
      },
      {
        step: '02',
        title: 'Communicate & Share Photos',
        description:
          'Speak via Video/Audio or type in WebSocket Chat while uploading clear clinical images if needed.',
      },
      {
        step: '03',
        title: 'Wrap Cleanly With Next Steps',
        description:
          'At close or voluntary leave, receive your summary, PDF prescription, and an option to schedule a 14-day follow-up.',
      },
    ],
    keyBenefits: [
      'Built specifically to remain functional on 3G Nigerian mobile connections.',
      'Automatic start_time and end_time session logging for clinical accountability.',
      'In-session file and clinical image sharing encrypted at rest.',
      'Seamless post-visit prompt for 50%-off follow-up scheduling.',
    ],
    faqs: [
      {
        question: 'What if my video freezes during an appointment?',
        answer:
          'Switch immediately to Audio-only or Text Chat inside the same room without losing your doctor or consultation timer.',
      },
      {
        question: 'Can I upload an existing lab result photo before or during the session?',
        answer:
          'Yes. You can attach images directly inside the consultation room stream for the doctor to inspect.',
      },
    ],
    cta: {
      primaryLabel: 'Try Browser Care Today',
      primaryHref: '/auth?flow=signup&intent=instant',
      secondaryLabel: 'How It Works',
      secondaryHref: '/how-it-works',
    },
  },
  {
    slug: 'digital-prescriptions',
    surface: 'marketing',
    badge: 'Verifiable Care Continuity',
    title: 'Printable PDF E-Prescriptions & SOAP Summaries',
    shortTitle: 'PDF E-Prescriptions',
    tagline:
      'Leave every consultation with clear clinical documentation, an MDCN-stamped PDF prescription, and instant PAT-XXXX pharmacy lookup.',
    summary:
      'Handwritten prescriptions get lost or misread at dispensary counters. Every Manga Healthcare consultation ends with structured SOAP notes, downloadable PDF prescriptions, lab/imaging requests, and Patient ID verification at partner pharmacies.',
    problemSolved:
      'Eliminates illegible handwriting errors, missing dosage instructions, and fragmented paper records between clinic visits and pharmacies.',
    experienceContribution:
      'Stores every past consultation summary, e-prescription, and diagnostic report permanently in your Health Records—accessible on demand or via your PAT-XXXX ID.',
    highlights: [
      {
        title: 'Structured Medication Tables',
        detail:
          'Lists exact drug name, dosage, frequency, and duration alongside prescribing clinician name and MDCN License Number.',
      },
      {
        title: 'Printable & Shareable PDF',
        detail:
          'Download crisp PDF e-prescriptions straight from your consultation or Health Records timeline anytime.',
      },
      {
        title: 'One-ID Pharmacy & Lab Handoff',
        detail:
          'Show your Patient ID (PAT-XXXX) at accredited partner pharmacies, labs, radiology centers, or referral hospitals.',
      },
      {
        title: 'Private Notes Strictly Shielded',
        detail:
          'Pharmacies only see medication orders; diagnostic labs only see test requisitions; confidential therapy notes remain private.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Clinician Signs Consultation Orders',
        description:
          'Your doctor finalizes SOAP assessment notes and any medication, lab, or referral requests before closing.',
      },
      {
        step: '02',
        title: 'Download PDF or Note Your PAT-XXXX',
        description:
          'Access the printable PDF prescription immediately in Consultations and Health Records.',
      },
      {
        step: '03',
        title: 'Fulfill at Accredited Partner Counters',
        description:
          'Present your PAT-XXXX ID at any partner pharmacy, diagnostic lab, or referral clinic—every lookup is NDPR audit-logged.',
      },
    ],
    keyBenefits: [
      'Zero handwritten ambiguity at Nigerian dispensary counters.',
      'Prescribing doctor license verified automatically on every document.',
      'Diagnostic lab PDFs flow cleanly back into your clinical timeline.',
      'Complete NDPR audit trail showing when authorized orders were retrieved.',
    ],
    faqs: [
      {
        question: 'Can I take my Manga PDF E-Prescription to any pharmacy?',
        answer:
          'Yes—you can download and print your signed PDF anywhere, or use your PAT-XXXX ID at accredited Manga network pharmacies for digital counter verification.',
      },
      {
        question: 'Do partner pharmacies see my full medical history or mental health notes?',
        answer:
          'No. Under strict NDPR scoping, retail pharmacies only view active prescription items and prescriber license info.',
      },
    ],
    cta: {
      primaryLabel: 'Explore Partner Specialties',
      primaryHref: '/specialties/retail-pharmacy',
      secondaryLabel: 'Explore All Products',
      secondaryHref: '/features',
    },
  },
  {
    slug: 'local-ngn-payments',
    surface: 'marketing',
    badge: 'Paystack & Flutterwave',
    title: 'Paystack, Bank Transfer & USSD + Follow-Up Savings',
    shortTitle: 'Secure Payment Gateway',
    tagline:
      'Zero Beta subscriptions. Pay per consultation cleanly in Naira using Debit Card, Bank Transfer, or USSD—with 50% off 14-day follow-ups.',
    summary:
      'Healthcare pricing should never surprise you. Manga Healthcare runs transparent pay-per-consultation pricing in Naira (₦10,000 GP / ₦15,000 Mental Health) with local Paystack and Flutterwave channels and automatic 50% follow-up savings.',
    problemSolved:
      'Removes international dollar-card failures and unnecessary monthly subscription lock-ins while encouraging medically safe follow-up reviews.',
    experienceContribution:
      'Lets you settle inside a crisp Paystack modal using Card, Direct Bank Transfer, or Nigerian bank USSD (*737#, *919#, *894#), backed by transparent 1-hour grace and automated refund protections.',
    highlights: [
      {
        title: 'All Local Payment Channels',
        detail:
          'Supports Nigerian Debit/Credit Cards, Instant Bank Transfers, and USSD dial codes directly inside checkout.',
      },
      {
        title: '50%-Off 14-Day Follow-Ups',
        detail:
          'Follow-up consultations drop automatically to ₦5,000 (GP) and ₦7,500 (Psychiatry/Counselling/Psychology).',
      },
      {
        title: '₦0 If Emergency Triage Halts',
        detail:
          'Checkout only opens after you clear the 8-symptom emergency check—flagged patients pay nothing.',
      },
      {
        title: 'Attendance Fairness Protection',
        detail:
          'Includes 1-hour grace window rules plus automatic refund & 5% next-visit credit protection if a clinician misses your slot.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Clear Mandatory Safety Triage',
        description:
          'Confirm no acute red-flag emergency symptoms before payment checkout unlocks.',
      },
      {
        step: '02',
        title: 'Choose Card, Transfer, or USSD',
        description:
          'Complete checkout seamlessly inside the Paystack gateway modal in Nigerian Naira.',
      },
      {
        step: '03',
        title: 'Unlock Instant or Scheduled Room',
        description:
          'Enter the live GP waiting queue immediately or lock your chosen specialist calendar slot.',
      },
    ],
    keyBenefits: [
      'No hidden monthly platform subscription during Beta.',
      'Instant payment confirmation without leaving the booking wizard.',
      '50% follow-up rate discount when returning within 14 days.',
      'Transparent no-attendance grace window and refund rules.',
    ],
    faqs: [
      {
        question: 'Can I pay via Bank Transfer or USSD without entering card details?',
        answer:
          'Yes. Inside the Paystack checkout modal you can switch cleanly between Card, Bank Transfer, and supported Nigerian Bank USSD codes.',
      },
      {
        question: 'How does the automated follow-up discount apply?',
        answer:
          'Within 14 days of a completed consultation, booking a follow-up review applies the discounted follow-up consultation rate automatically.',
      },
    ],
    cta: {
      primaryLabel: 'Compare Full NGN Pricing',
      primaryHref: '/pricing',
      secondaryLabel: 'Book Consultation',
      secondaryHref: '/auth?flow=signup&intent=instant',
    },
  },
];

export const DOCTOR_FEATURES: FeatureCatalogItem[] = [
  {
    slug: 'patient-intake-snapshot',
    surface: 'doctor',
    badge: 'Pre-Session Context',
    title: 'Pre-Session Patient Intake & Allergy Snapshot',
    shortTitle: 'Intake & Allergy Snapshot',
    tagline:
      'Review blood group, genotype, categorized severe allergies, chronic illnesses, and uploaded photos before writing a single prescription.',
    summary:
      'Every clinical encounter surfaces structured bio-data captured during patient intake—pinning Severe/Anaphylaxis drug and food allergies prominently inside your consultation workspace.',
    problemSolved:
      'Eliminates blind remote consultations where doctors must spend half the visit asking basic medication, allergy, and genotype questions.',
    experienceContribution:
      'Lets you walk into every video, audio, or chat consultation prepared with verified NDPR consent already logged and full clinical history at a glance.',
    highlights: [
      {
        title: 'Pinned Severe Allergy Alerts',
        detail:
          'Drug, Food, and Environmental allergies render visually before prescribing so contraindications are never overlooked.',
      },
      {
        title: 'Blood Group & Genotype',
        detail:
          'Structured biological sex, blood group, genotype (AA/AS/SS/AC), and active medications shown cleanly.',
      },
      {
        title: 'Clinical Photo Inspection',
        detail:
          'Inspect uploaded skin rash images and prior diagnostic lab PDFs right inside the consultation room.',
      },
      {
        title: 'Pre-Screened Triage Clearance',
        detail:
          'Every patient in your lobby or calendar has already cleared the mandatory 8-point emergency red-flag check.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Claim Queue or Open Scheduled Slot',
        description:
          'Enter the encounter room when an Instant Lobby patient is claimed or your scheduled time arrives.',
      },
      {
        step: '02',
        title: 'Review Pinned Bio-Data Sidebar',
        description:
          'Scan blood group, genotype, allergies, medications, and patient preferred language immediately.',
      },
      {
        step: '03',
        title: 'Consult With Full Continuity',
        description:
          'Access prior Manga encounter notes and lab uploads seamlessly inside the clinical record.',
      },
    ],
    keyBenefits: [
      'Saves clinical history-taking minutes on every visit.',
      'Reduces prescribing risk via prominent allergy badges.',
      'NDPR patient consent verified automatically prior to room access.',
      'All record reads protected by immutable audit_log tracking.',
    ],
    faqs: [
      {
        question: 'Do patients complete emergency screening before reaching me?',
        answer:
          'Yes. Patients with acute chest pain, breathing distress, stroke signs, or severe bleeding are halted at ₦0 and redirected to 112 ambulance care before queueing.',
      },
      {
        question: 'Can I see prior Manga consultation notes for returning follow-up patients?',
        answer:
          'Yes. Past SOAP notes, prescriptions, and uploaded partner diagnostic reports appear on the patient continuity timeline.',
      },
    ],
    cta: {
      primaryLabel: 'Apply as a Clinician',
      primaryHref: '/auth?mode=apply',
      secondaryLabel: 'Review Requirements',
      secondaryHref: '/requirements',
    },
  },
  {
    slug: 'availability-and-live-queue',
    surface: 'doctor',
    badge: 'Schedule & Queue Sync',
    title: 'Weekly Availability Slots & Live Queue Claiming',
    shortTitle: 'Schedule & Live Lobby',
    tagline:
      'Set weekly Start/End hours synced to your color-coded calendar, block vacation dates, toggle Pause Consultation, or claim surge patients.',
    summary:
      'You control when patients can schedule you. Weekly Start/End windows and slot durations (25–30 min or 40–45 min) populate patient booking calendars automatically—with blocked dates and Pause Consultation hiding unavailable times instantaneously.',
    problemSolved:
      'Prevents double bookings, off-hour surprises, and calendar contradictions between onboarding setup and day-to-day scheduling.',
    experienceContribution:
      'Balances predictable scheduled income (mandatory for Psychiatry, Counselling, and Psychology) with flexible Instant Lobby GP queue claiming.',
    highlights: [
      {
        title: 'Unified Weekly Availability & Duration',
        detail:
          'Set shared hours across days or per-day custom Start/End hours plus 25–30m or 40–45m slot durations in one flow.',
      },
      {
        title: 'Date & Period Blocking',
        detail:
          'Block specific calendar dates or multi-day ranges anytime; blocked dates become unselectable to patients immediately.',
      },
      {
        title: 'Header Pause Consultation Toggle',
        detail:
          'Step away cleanly anytime with a single header toggle that removes you from live queue & booking availability.',
      },
      {
        title: 'Live Ops Synchronized Queue',
        detail:
          'Verified GPs and LOC-XXXX locums see live waiting patients pulled directly from active backend queue operations.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Configure Weekly Hours & Duration',
        description:
          'Set your regular consultation hours during onboarding or refine anytime on Schedule & Slots.',
      },
      {
        step: '02',
        title: 'Block Dates or Pause Anytime',
        description:
          'Use calendar blocks for hospital shifts or leave, and Pause Consultation during short breaks.',
      },
      {
        step: '03',
        title: 'Receive 45m & 5m Alerts or Claim Queue',
        description:
          'Get automatic email & push reminders before scheduled visits, or claim triage-cleared GP lobby cases.',
      },
    ],
    keyBenefits: [
      'Zero contradiction between onboarding hours and Schedule & Slots.',
      'Color-coded availability calendar visualization built in.',
      'Unverified clinicians are safely blocked from bookings until Admin approval.',
      'Automated 45-minute and 5-minute reminders reduce missed slots.',
    ],
    faqs: [
      {
        question: 'Can Psychiatrists, Counsellors, and Psychologists claim the Instant Lobby?',
        answer:
          'No. Therapy and psychiatry sessions run strictly via scheduled calendar slots so clinicians have uninterrupted 45-minute preparation.',
      },
      {
        question: 'What happens to my calendar when I activate Pause Consultation?',
        answer:
          'Your profile stops accepting new instant queue claims and new patient calendar bookings until you toggle it back to active.',
      },
    ],
    cta: {
      primaryLabel: 'Configure Your Practice',
      primaryHref: '/auth?mode=apply',
      secondaryLabel: 'See How Workflow Runs',
      secondaryHref: '/how-it-works',
    },
  },
  {
    slug: 'multi-modal-clinical-room',
    surface: 'doctor',
    badge: 'Automated Time Guardrails',
    title: 'Multi-Modal Consultation Room & Attendance Logging',
    shortTitle: 'Clinical Video/Chat Room',
    tagline:
      'Consult via WebRTC video, voice audio, or text chat with automatic start/end timestamps, 10m/5m/30s closing prompts, and grace protections.',
    summary:
      'Designed specifically for real Nigerian bandwidth conditions. Rooms lock until exact scheduled slot times, log start_time and attendance heartbeats automatically, and prompt both clinician and patient cleanly as closing approaches.',
    problemSolved:
      'Protects clinicians from early room interruptions, disputed call durations, and dropped video sessions on mobile data.',
    experienceContribution:
      'Tracks attendance objectively (+2% next-consultation bonus when a clinician waits >=10 mins on a patient no-show) while preserving audio/chat continuity.',
    highlights: [
      {
        title: 'Exact Slot-Time Entry Lock',
        detail:
          'Scheduled rooms block premature entry prior to the booked slot window, preventing interruptions while you finish prior cases.',
      },
      {
        title: 'Video, Audio & WebSocket Chat',
        detail:
          'Drop cleanly from video to voice audio or live chat without terminating your encounter or payment eligibility.',
      },
      {
        title: '10m, 5m & 30s Wrap Countdowns',
        detail:
          'In-room alerts help both parties wrap clinical questions and issue prescriptions cleanly on schedule.',
      },
      {
        title: 'Objective Attendance Audit',
        detail:
          '30-second heartbeats and 1-hour grace window logic protect honest attendance against unfair no-show disputes.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Open Room at Scheduled Slot or Claim',
        description:
          'Join directly from your Consultations hub or live queue card once the slot window opens.',
      },
      {
        step: '02',
        title: 'Consult & Inspect Shared Photos',
        description:
          'Use video, audio, or chat alongside uploaded rash photos inside the split-screen encounter.',
      },
      {
        step: '03',
        title: 'Finish Cleanly With Chart & Prompts',
        description:
          'Save structured clinical documentation so completion triggers accrual in your payout ledger.',
      },
    ],
    keyBenefits: [
      'Automatic start_time and end_time session capture.',
      '+2% next-consultation bonus credit if you attend >=10 min on a patient default.',
      'Full encounter history (scheduled & instant) archived in Consultations.',
      'Resilient audio/chat fallback preserves 3G encounters.',
    ],
    faqs: [
      {
        question: 'What happens if a scheduled patient does not show up?',
        answer:
          'If you attend in-room for at least 10 minutes during the allotted window and the patient never joins past the 1-hour grace period, you receive a +2% commission bonus on your next consultation.',
      },
      {
        question: 'Where can I reference my past instant and scheduled consultations?',
        answer:
          'Your Consultations hub archives every upcoming, active, and completed instant or scheduled encounter with full SOAP & prescription details.',
      },
    ],
    cta: {
      primaryLabel: 'Explore Clinical Workflow',
      primaryHref: '/how-it-works',
      secondaryLabel: 'Apply as a Clinician',
      secondaryHref: '/auth?mode=apply',
    },
  },
  {
    slug: 'structured-soap-charting',
    surface: 'doctor',
    badge: 'MDCN-Grade EHR',
    title: 'Structured SOAP Clinical Documentation',
    shortTitle: 'Structured SOAP Charting',
    tagline:
      'Chart cleanly with Chief Complaint, Body of Hx, Assessment, and Plan—never messy free-text-only boxes.',
    summary:
      'Clinical documentation should be fast during an encounter and unmistakable months later. Our split-screen EHR enforces structured SOAP sections tied permanently to each consultation ID.',
    problemSolved:
      'Unstructured chat logs make follow-up continuity, audit reviews, and referral handoffs nearly impossible.',
    experienceContribution:
      'Guides fast 90-second documentation right beside the patient video/chat panel, cleanly feeding future follow-ups while keeping private mental health notes shielded from pharmacy/lab partners.',
    highlights: [
      {
        title: 'Four Explicit SOAP Sections',
        detail:
          'Dedicated fields for Chief Complaint, Body of Hx (HPI), Clinical Assessment, and Treatment Plan.',
      },
      {
        title: 'Split-Screen Workspace',
        detail:
          'Chart notes alongside live chat, uploaded clinical images, and patient allergy banners without switching browser tabs.',
      },
      {
        title: 'Patient & Follow-Up Continuity',
        detail:
          'Saved assessments flow directly into your future 14-day follow-up reviews so care builds seamlessly.',
      },
      {
        title: 'NDPR Partner Shielding',
        detail:
          'Private consultation and therapy notes stay encrypted for patient & authorized clinicians—never leaked to retail dispensaries.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Capture History Live During Visit',
        description:
          'Record Chief Complaint and Body of Hx directly in the right-hand clinical drawer during your video/chat call.',
      },
      {
        step: '02',
        title: 'Finalize Assessment & Plan',
        description:
          'Complete structured assessment and patient care plan before issuing medications or lab requisitions.',
      },
      {
        step: '03',
        title: 'Lock Permanent Patient Record',
        description:
          'Archive structured JSON notes cleanly to the patient encounter timeline under NDPR audit compliance.',
      },
    ],
    keyBenefits: [
      'Structured clinical documentation compliant with MDCN audit expectations.',
      'Feeds post-visit patient consultation summaries cleanly.',
      'Reduces charting fatigue with clear, purposeful sections.',
      'Strictly protects sensitive therapy notes from third-party partner counters.',
    ],
    faqs: [
      {
        question: 'Can retail pharmacies read my SOAP history or mental health notes?',
        answer:
          'Never. Retail pharmacies only retrieve medication prescription rows. Diagnostic labs only retrieve test requisitions.',
      },
      {
        question: 'Is SOAP completion tied to consultation closure?',
        answer:
          'Yes—completing structured documentation ensures encounter closure, patient summary delivery, and ledger accrual.',
      },
    ],
    cta: {
      primaryLabel: 'Apply as a Clinician',
      primaryHref: '/auth?mode=apply',
      secondaryLabel: 'See Clinician Specialities',
      secondaryHref: '/specialties',
    },
  },
  {
    slug: 'eprescriptions-and-referrals',
    surface: 'doctor',
    badge: '1-Click PDF & Orders',
    title: '1-Click PDF E-Prescriptions, Lab Orders & Referrals',
    shortTitle: 'PDF E-Rx & Referrals',
    tagline:
      'Generate structured drug prescriptions, diagnostic requisitions, and specialist hospital referrals directly tied to PAT-XXXX.',
    summary:
      'Add medication rows with exact drug name, dosage, frequency, and duration, or attach diagnostic lab, imaging, and hospital referrals. The system renders a printable, MDCN-verified PDF for the patient and syncs scoped orders to partner.mangahealthcare.com.',
    problemSolved:
      'Stops phone calls from confused pharmacists over blurry WhatsApp prescription photos and keeps diagnostic lab PDFs linked to the ordering doctor.',
    experienceContribution:
      'Lets you issue clean prescriptions and receive completed diagnostic lab/radiology PDF uploads right inside your encounter timeline.',
    highlights: [
      {
        title: 'Structured E-Rx Builder',
        detail:
          'Dedicated Drug Name, Dosage, Frequency, and Duration fields automatically formatted into a verifiable PDF.',
      },
      {
        title: 'MDCN Identity Stamped',
        detail:
          'Every generated order includes your name and verified MDCN License Number so partner counters trust it immediately.',
      },
      {
        title: 'Scoped Lab & Radiology Orders',
        detail:
          'Diagnostic labs and radiology centers retrieve your test requests via PAT-XXXX and upload PDF reports back cleanly.',
      },
      {
        title: 'Referral Hospital Continuity',
        detail:
          'When physical examination is required, accredited referral hospitals view structured clinical context safely.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Build Medication or Diagnostic Order',
        description:
          'Enter drug dosage, frequency, duration, or lab/imaging/referral details inside the encounter panel.',
      },
      {
        step: '02',
        title: 'Generate PDF & Sync PAT-XXXX',
        description:
          'Click issue to produce the printable PDF for the patient and authorize scoped partner counter lookup.',
      },
      {
        step: '03',
        title: 'Receive Lab/Imaging Results Back',
        description:
          'Diagnostic labs upload completed PDF reports directly to the record ahead of your follow-up consultation.',
      },
    ],
    keyBenefits: [
      'Eliminates pharmacy transcription mistakes.',
      'Keeps every issued drug and lab test tied permanently to the consultation.',
      'Closes the loop when partner labs upload PDF test reports.',
      'Every partner counter retrieval is automatically NDPR audit-logged.',
    ],
    faqs: [
      {
        question: 'How do diagnostic lab results get back to me?',
        answer:
          'Once a patient visits an accredited Diagnostic Lab or Radiology partner using PAT-XXXX, the facility uploads the completed PDF report straight into the platform.',
      },
      {
        question: 'Can Counsellors and Clinical Psychologists prescribe controlled medications?',
        answer:
          'No. Medication e-prescribing tracks strictly match verified medical prescribing authority (MDCN physicians and psychiatrists).',
      },
    ],
    cta: {
      primaryLabel: 'Explore How Practice Works',
      primaryHref: '/how-it-works',
      secondaryLabel: 'Apply as a Clinician',
      secondaryHref: '/auth?mode=apply',
    },
  },
  {
    slug: 'biweekly-payout-ledger',
    surface: 'doctor',
    badge: 'Automated NUBAN Settlement',
    title: 'Biweekly Accrued Payout Ledger & Locum Track',
    shortTitle: 'Payout Ledger & Locum ID',
    tagline:
      'Platform-governed NGN fees, NUBAN-verified bank resolution, live ACCRUED ledger tracking, and 14-day biweekly settlement.',
    summary:
      'Doctors shouldn’t haggle fees or chase manual spreadsheets. Every documented consultation accrues transparently in your earnings ledger using platform-governed pricing and settles biweekly into your verified Nigerian bank account.',
    problemSolved:
      'Removes pricing negotiation friction and delayed clinic stipends while giving surge Locum clinicians clear LOC-XXXX earnings tracking.',
    experienceContribution:
      'Lets you verify your bank account name via NUBAN lookup during onboarding, track every completed visit in real time, and estimate biweekly take-home earnings.',
    highlights: [
      {
        title: 'Platform-Governed Consultation Fees',
        detail:
          'Consistent network rates (₦10k GP / ₦5k Follow-Up / ₦15k Mental Health / ₦7.5k Follow-Up) configured centrally.',
      },
      {
        title: 'NUBAN Bank Account Lookup',
        detail:
          'Verify your bank and account number during onboarding with no forced mismatch restriction against MDCN middle names.',
      },
      {
        title: 'ACCRUED → PAID_BIWEEKLY Ledger',
        detail:
          'Audit every consultation’s gross amount, commission split, bonus credits, and 14-day payout cycle status.',
      },
      {
        title: 'Locum ID (LOC-XXXX) Surge Track',
        detail:
          'Vetted locums receive Admin-issued LOC-XXXX login credentials for peak-queue surge coverage.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Link Nigerian Bank Account in Onboarding',
        description:
          'Select your bank and account number so NUBAN verification resolves the beneficiary account name.',
      },
      {
        step: '02',
        title: 'Complete & Document Consultations',
        description:
          'Completed encounters with saved SOAP documentation move immediately into ACCRUED ledger status.',
      },
      {
        step: '03',
        title: 'Receive 14-Day Biweekly Settlement',
        description:
          'Accrued balances settle cleanly on the biweekly payout schedule into your verified bank account.',
      },
    ],
    keyBenefits: [
      'No manual fee haggling with patients.',
      'Includes +2% next-consultation bonus when waiting >=10m on patient no-shows.',
      'Full itemised payout history visible inside your Biweekly Ledger tab.',
      'Available across General Practitioners, Therapists, and LOC-XXXX Locums.',
    ],
    faqs: [
      {
        question: 'Must my bank account name match my MDCN certificate name word-for-word?',
        answer:
          'No. NUBAN bank verification matches your selected Nigerian bank and account number directly without rejecting valid hyphenated or middle-name differences.',
      },
      {
        question: 'Where can I estimate my biweekly net earnings before joining?',
        answer:
          'Use the interactive Biweekly NGN Payout Estimator on our Earnings & Payment page anytime.',
      },
    ],
    cta: {
      primaryLabel: 'Calculate Biweekly Earnings',
      primaryHref: '/earnings',
      secondaryLabel: 'Apply as a Clinician',
      secondaryHref: '/auth?mode=apply',
    },
  },
];

export const PARTNER_FEATURES: FeatureCatalogItem[] = [
  {
    slug: 'patient-id-lookup',
    surface: 'partner',
    badge: 'Zero Hardware Bloat',
    title: '1-Input Patient ID (PAT-XXXX) Counter Lookup',
    shortTitle: 'Patient ID Lookup',
    tagline:
      'Enter one Patient ID (PAT-XXXX) in any desktop, tablet, or counter browser to retrieve active digital orders in seconds.',
    summary:
      'Built for real Nigerian pharmacy and laboratory front desks. There is no proprietary POS terminal to purchase and no complex HL7 integration required—just a fast browser lookup gated by active facility verification.',
    problemSolved:
      'Eliminates costly EHR integration projects and deciphering torn, smeared, or WhatsApp-screenshotted paper prescriptions.',
    experienceContribution:
      'Turns walk-in telemedicine patients into clean counter workflows in under 60 seconds, with Lookup access strictly enabled once your facility clears Admin accreditation.',
    highlights: [
      {
        title: 'Any Browser, Any Counter',
        detail:
          'Works smoothly on desktop monitors, reception tablets, and counter laptops over standard Nigerian internet.',
      },
      {
        title: 'Instant Modal Order Verification',
        detail:
          'Verify & Fetch opens active scoped records cleanly inside a focused counter modal alongside fulfillment history.',
      },
      {
        title: 'Facility-Verification Gate',
        detail:
          'Unverified accounts cannot run Patient ID lookups until Admin Compliance approves uploaded licenses.',
      },
      {
        title: 'Zero Beta Software Cost',
        detail:
          '₦0 onboarding fee, ₦0 monthly subscription, and ₦0 per-lookup charge during Beta.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Receive Patient ID (PAT-XXXX)',
        description:
          'Walk-in patient presents their PAT-XXXX identifier or downloaded PDF printout at your reception counter.',
      },
      {
        step: '02',
        title: 'Enter ID & Open Scoped Modal',
        description:
          'Input PAT-XXXX in your Partner Portal lookup screen to verify active clinical orders.',
      },
      {
        step: '03',
        title: 'Fulfill & Record Action',
        description:
          'Confirm dispensing or upload diagnostic PDFs—updating your partner fulfillment history cleanly.',
      },
    ],
    keyBenefits: [
      'No specialized POS hardware or software downloads required.',
      'Fast counter UX designed around reception speed.',
      'Protected behind verified PRT-XXXX facility authentication.',
      'Every query automatically records an immutable NDPR audit entry.',
    ],
    faqs: [
      {
        question: 'Can we test Patient ID lookup before submitting CAC and PCN/MLSCN documents?',
        answer:
          'No. For patient privacy and regulatory safety, Patient ID verification unlocks strictly after Admin reviews and verifies your facility credentials.',
      },
      {
        question: 'Does Manga charge a fee per lookup?',
        answer:
          'No. Counter lookups and partner portal access are 100% free during Beta.',
      },
    ],
    cta: {
      primaryLabel: 'Start Facility Onboarding',
      primaryHref: '/auth?flow=signup',
      secondaryLabel: 'See How Lookup Works',
      secondaryHref: '/how-it-works',
    },
  },
  {
    slug: 'eprescription-verification',
    surface: 'partner',
    badge: 'Community & Retail Pharmacies',
    title: 'Tamper-Proof Digital E-Prescription Dispensing',
    shortTitle: 'E-Prescription Verification',
    tagline:
      'Dispense structured medications cleanly with exact drug names, dosage, duration, and verifiable prescriber MDCN license numbers.',
    summary:
      'Designed specifically for PCN-registered retail and community pharmacies. Pharmacy counters view active prescription rows cleanly, confirm prescriber authenticity, dispense medication, and mark fulfillment status in one click.',
    problemSolved:
      'Prevents dispensing errors caused by illegible handwriting, forged paper scripts, or missing dosage duration.',
    experienceContribution:
      'Keeps your pharmacy strictly within PCN/NDPR scope—displaying prescriptions clearly while hiding diagnostic history and private therapy transcripts.',
    highlights: [
      {
        title: 'Standardized Medication Rows',
        detail:
          'Every script displays Drug Name, Dosage, Frequency, and Duration cleanly with zero abbreviations confusion.',
      },
      {
        title: 'Prescriber MDCN Verification',
        detail:
          'Verify the ordering clinician’s full name and active MDCN license number right inside the order modal.',
      },
      {
        title: '1-Click Dispensed Confirmation',
        detail:
          'Confirm dispensed status directly in the portal and keep an automatic dispensary fulfillment log.',
      },
      {
        title: 'Direct Counter Settlement',
        detail:
          'Patients pay your pharmacy counter directly at your regular retail prices.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Query Patient ID at Dispensary',
        description:
          'Enter PAT-XXXX inside your verified Pharmacy portal to load active prescriptions only.',
      },
      {
        step: '02',
        title: 'Verify Script & Clinician MDCN ID',
        description:
          'Review each prescribed medicine, dosage, and prescriber registration details cleanly.',
      },
      {
        step: '03',
        title: 'Collect Counter Payment & Confirm Dispensed',
        description:
          'Settle medication purchase at your counter and mark the prescription as dispensed.',
      },
    ],
    keyBenefits: [
      'Eliminates illegible handwritten prescriptions permanently.',
      'Prevents unauthorized repeat dispensing after order fulfillment.',
      'Strictly scoped to prescriptions only under NDPA data minimization.',
      'Builds a verifiable digital pharmacy fulfillment log.',
    ],
    faqs: [
      {
        question: 'Can a Retail Pharmacy view lab orders or doctor SOAP notes?',
        answer:
          'No. Facility type locks data visibility automatically—Retail Pharmacies only view medication prescriptions required to dispense safely.',
      },
      {
        question: 'How do patients pay for dispensed medicines?',
        answer:
          'Patients pay your pharmacy directly at your counter using your existing cash, POS card, or bank transfer channels.',
      },
    ],
    cta: {
      primaryLabel: 'Explore Pharmacy Tier',
      primaryHref: '/specialties/retail-pharmacy',
      secondaryLabel: 'Onboard Your Pharmacy',
      secondaryHref: '/auth?flow=signup',
    },
  },
  {
    slug: 'diagnostic-result-upload',
    surface: 'partner',
    badge: 'Diagnostic Labs & Radiology',
    title: 'Diagnostic Lab & Radiology Report Uploads',
    shortTitle: 'Diagnostic Result Uploads',
    tagline:
      'Retrieve clinician-ordered lab panels and imaging requisitions via PAT-XXXX and upload signed PDF results back to patient & doctor.',
    summary:
      'Diagnostic laboratories (MLSCN) and radiology centers retrieve exact test and scan requisitions without phone-call clarification, then attach signed PDF reports straight into the patient’s care record.',
    problemSolved:
      'Stops patients arriving with vague verbal test requests and removes WhatsApp/email bottlenecks when delivering completed scan or lab PDFs.',
    experienceContribution:
      'Connects your diagnostic center smoothly into follow-up telemedicine loops—once you upload the PDF report, both patient and clinician access it for their 14-day review.',
    highlights: [
      {
        title: 'Scoped Test & Scan Requests',
        detail:
          'Labs and radiology counters view only active diagnostic requisitions—never unrelated medication or therapy notes.',
      },
      {
        title: 'Direct PDF Report Upload',
        detail:
          'Attach signed laboratory or imaging PDFs cleanly against the matching Patient ID order.',
      },
      {
        title: 'Encrypted In Transit & At Rest',
        detail:
          'Diagnostic uploads store encrypted on R2/S3 infrastructure under NDPR governance.',
      },
      {
        title: 'Direct Lab Counter Billing',
        detail:
          'Collect test fees directly from the walk-in patient with zero platform commission cut.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Verify Diagnostic Order via PAT-XXXX',
        description:
          'Retrieve exact clinician-ordered tests or scans alongside ordering physician MDCN details.',
      },
      {
        step: '02',
        title: 'Collect Sample / Conduct Scan & Bill Direct',
        description:
          'Handle patient billing directly at your lab or diagnostic reception desk.',
      },
      {
        step: '03',
        title: 'Upload Completed Diagnostic PDF',
        description:
          'Upload the signed result file so the patient and ordering doctor receive it automatically.',
      },
    ],
    keyBenefits: [
      'Clean digital test requisitions cut sample-collection mistakes.',
      'Instant PDF report delivery accelerates 14-day follow-up bookings.',
      'Separate role scoping for Diagnostic Labs (MLSCN) and Radiology Centers.',
      'Automatic audit trail on every diagnostic access and upload.',
    ],
    faqs: [
      {
        question: 'Can a Diagnostic Lab see a patient’s medications or psychiatric history?',
        answer:
          'No. Diagnostic Labs and Radiology Centers are strictly scoped to view only diagnostic test/scan requests.',
      },
      {
        question: 'Does Manga take a cut from diagnostic test fees?',
        answer:
          'No. Patients settle lab and scan fees directly with your facility.',
      },
    ],
    cta: {
      primaryLabel: 'Explore Lab Tier',
      primaryHref: '/specialties/diagnostic-laboratory',
      secondaryLabel: 'Start Facility Accreditation',
      secondaryHref: '/auth?flow=signup',
    },
  },
  {
    slug: 'referral-continuity',
    surface: 'partner',
    badge: 'Referral Hospitals & Clinics',
    title: 'Hospital & Specialist Referral Continuity',
    shortTitle: 'Referral Continuity',
    tagline:
      'Receive structured clinical referral summaries (excluding private therapy notes) when telemedicine escalates to in-person physical care.',
    summary:
      'Telemedicine knows its limits. Whenever physical palpation, inpatient admission, or in-person specialist review is needed, accredited Referral Hospitals and Clinics access full clinical referral context via PAT-XXXX.',
    problemSolved:
      'Referred patients normally arrive at hospital A&E or specialist outpatients with zero history from their teleconsultation, forcing repeated tests.',
    experienceContribution:
      'Referral Hospitals are the only partner tier authorized to view full continuity summaries—paired with strict protection for private mental health therapy transcripts.',
    highlights: [
      {
        title: 'Highest Authorized Partner Tier',
        detail:
          'Accredited under State MoH / HEFAMAA registration to view bio-data, prescriptions, diagnostics, and referral notes together.',
      },
      {
        title: 'Structured Referral Rationale',
        detail:
          'View physician Chief Complaint, Assessment, Plan, and specific physical exam / specialist escalation notes.',
      },
      {
        title: 'Private Therapy Shield',
        detail:
          'Confidential psychotherapy & counselling transcripts stay shielded to uphold mental health privacy.',
      },
      {
        title: 'Pre-Screened Acute Separation',
        detail:
          'Clear distinction between acute 112 redirects and scheduled routine/specialist hospital referrals.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Accredit Hospital or Clinic Facility',
        description:
          'Complete 4-step onboarding with CAC, State MoH / HEFAMAA permit, and Medical Director MDCN ID.',
      },
      {
        step: '02',
        title: 'Retrieve Full Referral Context via PAT-XXXX',
        description:
          'Enter Patient ID at outpatient reception to inspect referral history, allergies, prescriptions, and lab PDFs.',
      },
      {
        step: '03',
        title: 'Deliver Seamless In-Person Care',
        description:
          'Transition patients cleanly into specialist examination without repeating baseline history.',
      },
    ],
    keyBenefits: [
      'Exclusive full-record referral continuity tier for accredited hospitals/clinics.',
      'Prevents allergic drug administration with visible bio-data flags.',
      'Zero software licensing fee during Beta.',
      'Full NDPA / NDPR audit_log trace across every lookup.',
    ],
    faqs: [
      {
        question: 'Why are Referral Hospitals treated differently from Pharmacies or Labs?',
        answer:
          'Managing clinicians inside a receiving hospital require medication, allergy, diagnostic, and assessment context to deliver safe physical care—while pharmacies and labs only need scoped orders.',
      },
      {
        question: 'Can we switch facility type from Pharmacy to Referral Hospital later?',
        answer:
          'Facility type locks upon verification to match submitted licenses. It can only be changed while status is Pending or Rejected, or by re-submitting Hospital credentials to Compliance.',
      },
    ],
    cta: {
      primaryLabel: 'Explore Referral Hospital Tier',
      primaryHref: '/specialties/referral-hospital',
      secondaryLabel: 'Review Accreditation Docs',
      secondaryHref: '/requirements',
    },
  },
  {
    slug: 'ndpr-audit-compliance',
    surface: 'partner',
    badge: 'NDPA / NDPR Defense',
    title: 'Scoped Privacy & Immutable NDPR Audit Trail',
    shortTitle: 'NDPR Compliance & Audit',
    tagline:
      'Protect your facility and your patients with facility-tier data minimization, TLS + at-rest encryption, and automatic audit_log records.',
    summary:
      'Healthcare partnerships collapse if data leaks. Manga Healthcare enforces strict NDPA / NDPR rules at every API boundary—ensuring only vetted PRT-XXXX facilities inspect Patient IDs and logging every action permanently.',
    problemSolved:
      'Protects pharmacies, labs, and hospitals from unauthorized staff browsing, mismatched record exposure, and regulatory audit failures.',
    experienceContribution:
      'Gives Pharmacy Superintendents and Lab Directors clear compliance defense backed by PCN, MLSCN, HEFAMAA, and NDPA documentation.',
    highlights: [
      {
        title: '4-Tier Least-Privilege Scoping',
        detail:
          'Role enforcement guarantees pharmacies see E-Rx, labs/radiology see diagnostics, and hospitals see continuity referrals.',
      },
      {
        title: 'Immutable audit_log Stream',
        detail:
          'Automatically records facility user, Partner ID, Patient ID, timestamp, and action on every counter lookup.',
      },
      {
        title: 'Explicit Patient Consent Foundation',
        detail:
          'Every patient record originates under explicit NDPR & Telemedicine consent captured before booking.',
      },
      {
        title: 'Mandatory Credential Approval Gate',
        detail:
          'Suspended or unverified partner facilities are automatically blocked from Patient ID queries.',
      },
    ],
    howItWorksSteps: [
      {
        step: '01',
        title: 'Accept NDPR Partner Confidentiality',
        description:
          'Complete Partner Consent and upload active Nigerian regulatory credentials during onboarding.',
      },
      {
        step: '02',
        title: 'Operate Inside Scoped Endpoints',
        description:
          'Portal APIs strip unauthorized fields automatically based on your locked facility category.',
      },
      {
        step: '03',
        title: 'Maintain Verifiable Access History',
        description:
          'Every query and fulfillment update writes cleanly to compliance audit trails.',
      },
    ],
    keyBenefits: [
      'Aligns directly with Nigeria Data Protection Act (NDPA) & NDPR standards.',
      'Protects confidential psychotherapy & counselling records from disclosure.',
      'Clear regulatory separation across PCN, MLSCN, RRBN, and HEFAMAA.',
      'Transparent compliance documentation accessible anytime.',
    ],
    faqs: [
      {
        question: 'Are therapy session transcripts ever accessible via Partner Portal?',
        answer:
          'No. Mental health therapy transcripts are strictly excluded from all Partner Portal views, including Referral Hospitals.',
      },
      {
        question: 'What happens if a facility’s annual license expires or compliance revokes status?',
        answer:
          'Ops can suspend verification immediately, blocking all further Patient ID queries until renewed documentation is approved.',
      },
    ],
    cta: {
      primaryLabel: 'Read Full Compliance Guide',
      primaryHref: '/compliance',
      secondaryLabel: 'Onboard Your Facility',
      secondaryHref: '/auth?flow=signup',
    },
  },
];

export const CLINICIAN_SPECIALTIES: SpecialtyCatalogItem[] = [
  {
    slug: 'general-practitioner',
    category: 'clinician',
    title: 'General Practitioner',
    shortTitle: 'General Practitioner (GP)',
    badge: 'MDCN Verified',
    regulatoryBody: 'Medical and Dental Council of Nigeria (MDCN)',
    careMode: 'Instant Lobby ("Talk to Doctor Now") & Scheduled Slots',
    pricingNote: '₦10,000 Standard • ₦5,000 14-Day Follow-Up',
    tagline:
      'First-line Nigerian physicians diagnosing everyday acute illness, chronic disease reviews, infections, and skin complaints via Video, Audio, or 3G Chat.',
    summary:
      'General Practitioners form the core of Manga Healthcare—serving both the live "Talk to Doctor Now" instant waiting lobby (30-min sessions) and scheduled calendar consultations. Every patient passes an 8-point emergency red-flag check before reaching a GP.',
    conditionsOrServices: [
      'Uncomplicated malaria symptoms, typhoid workup & acute fevers',
      'Upper respiratory coughs, sinusitis & uncomplicated infections',
      'Skin rashes & allergies (with clinical rash photo uploads)',
      'Hypertension & diabetes continuity follow-ups & lab reviews',
      'PDF E-Prescriptions, diagnostic lab orders & specialist referrals',
    ],
    howItWorksForPatients: [
      'Complete quick bio-data & mandatory 8-point emergency safety screen.',
      'Choose "Talk to Doctor Now" for the live waiting room or pick an open GP calendar slot.',
      'Consult via Video, Audio, or low-data Text Chat and upload photos cleanly.',
      'Receive SOAP summary & signed PDF E-Prescription verifiable via PAT-XXXX.',
    ],
    requirementsForProviders: [
      'Active MDCN Practicing License Number & uploaded current certificate.',
      'Primary Medical Degree (MBBS / MBChB) & practice background verification.',
      'Weekly Start/End schedule, slot duration preference, and NUBAN bank account.',
      'Optional Admin-issued LOC-XXXX Locum credential for peak surge shifts.',
    ],
    experienceContribution:
      'Delivers trusted Nigerian primary care in minutes without waiting-room crowding for patients—and structured, allergy-aware, biweekly-paid practice for verified GPs and Locums.',
    faqs: [
      {
        question: 'Can a GP handle chest pain or severe difficulty breathing remotely?',
        answer:
          'No. Those acute symptoms trigger our mandatory 8-point triage halt before payment and instruct the patient to call 112 or 767 immediately.',
      },
      {
        question: 'Can GPs practice both scheduled slots and Instant Lobby shifts?',
        answer:
          'Yes. Verified GPs configure weekly calendar slots AND can claim waiting patients from the Instant Lobby (or work surge shifts via Locum ID LOC-XXXX).',
      },
    ],
  },
  {
    slug: 'psychiatrist',
    category: 'clinician',
    title: 'Psychiatrist',
    shortTitle: 'Psychiatrist',
    badge: 'MDCN Psychiatry Verified',
    regulatoryBody: 'Medical and Dental Council of Nigeria (MDCN) — Psychiatry',
    careMode: 'Protected 45-Min Scheduled Calendar Slots Only',
    pricingNote: '₦15,000 Standard • ₦7,500 14-Day Follow-Up',
    tagline:
      'Specialist medical psychiatric evaluations, medication management, and private scheduled care—shielded by strict NDPR confidentiality.',
    summary:
      'Licensed Nigerian Psychiatrists on Manga Healthcare consult strictly via protected 45-minute scheduled calendar appointments so every evaluation receives unhurried preparation, privacy, and continuity with the same specialist.',
    conditionsOrServices: [
      'Clinical mood, anxiety, sleep & trauma-related psychiatric evaluation',
      'Psychiatric medication initiation, titration & follow-up reviews',
      'Physical-mental health comorbidity coordination & lab monitoring',
      'Structured PDF E-Prescriptions where clinically indicated',
      'Private psychiatric documentation strictly excluded from pharmacy/lab views',
    ],
    howItWorksForPatients: [
      'Clear the 8-point safety check (acute self-harm crisis halts booking cleanly with 112 crisis routing).',
      'Filter verified Psychiatrists and book a protected 45-minute date & time slot.',
      'Attend privately from your browser over Video, Audio, or Text Chat with 45m & 5m reminders.',
      'Return within 14 days at the discounted ₦7,500 follow-up rate for medication review.',
    ],
    requirementsForProviders: [
      'Active MDCN Practicing License Number + Psychiatry specialist qualification.',
      'Dedicated weekly calendar availability (40–45 minute scheduled slot duration).',
      'Strict NDPR mental health confidentiality & consent attestation.',
      'NUBAN bank details for 14-day ACCRUED → PAID_BIWEEKLY settlement.',
    ],
    experienceContribution:
      'Brings discreet, stigma-free specialist psychiatric care to Nigerians nationwide while protecting private therapy records from unauthorized third-party exposure.',
    faqs: [
      {
        question: 'Why must Psychiatry sessions be scheduled in advance?',
        answer:
          'Mental health evaluation requires uninterrupted 45-minute blocks and preparation, so Instant Lobby drop-ins are intentionally disabled for Psychiatry.',
      },
      {
        question: 'Can a partner pharmacy see psychiatric consultation notes on my prescription?',
        answer:
          'Never. Partner pharmacies only retrieve authorized medication lines, while private mental health notes remain locked.',
      },
    ],
  },
  {
    slug: 'counsellor',
    category: 'clinician',
    title: 'Counsellor',
    shortTitle: 'Counsellor',
    badge: 'CPCN / CASSON Verified',
    regulatoryBody: 'Counsellors Registration Board (CPCN / CASSON)',
    careMode: 'Protected 45-Min Scheduled Calendar Slots Only',
    pricingNote: '₦15,000 Standard • ₦7,500 14-Day Follow-Up',
    tagline:
      'Verified Nigerian guidance, grief, burnout, relationship, and behavioural counsellors offering calm scheduled sessions from anywhere.',
    summary:
      'Counsellors accredited under CPCN / CASSON conduct structured, confidential 45-minute calendar appointments—helping individuals navigate stress, burnout, life transitions, grief, and family challenges without travel stigma.',
    conditionsOrServices: [
      'Workplace burnout, acute stress & life transition counselling',
      'Grief, bereavement & emotional adjustment support',
      'Relationship, family & caregiving strain guidance',
      'Structured continuity check-ins with discounted 14-day follow-ups',
      'Escalation referral to Psychiatry when medical prescribing is needed',
    ],
    howItWorksForPatients: [
      'Clear pre-booking safety triage (acute self-harm crisis surfaces immediate emergency help).',
      'Browse Counsellors by spoken Nigerian languages and real open calendar slots.',
      'Consult privately via browser Video, Audio, or quiet Text Chat from home.',
      'Schedule continuity follow-up sessions in 1 tap at close.',
    ],
    requirementsForProviders: [
      'Valid CPCN or CASSON registration number & uploaded credential.',
      'Counselling degree & practice background verified by Admin/Ops.',
      'Weekly calendar slot configuration (40–45 minute scheduled format).',
      'Non-prescribing scope alignment with clean Psychiatry/GP referral paths.',
    ],
    experienceContribution:
      'Makes accredited Nigerian counselling private, culturally fluent (supporting local languages), and dependable on 3G audio or chat.',
    faqs: [
      {
        question: 'Do Counsellors issue medication prescriptions on Manga Healthcare?',
        answer:
          'No. Counsellors focus on structured therapeutic support and refer seamlessly to MDCN-licensed Psychiatrists or GPs when medication evaluation is needed.',
      },
      {
        question: 'Are Counselling notes shared with employers or pharmacies?',
        answer:
          'Never. Counselling records remain strictly confidential under NDPA / NDPR patient consent rules.',
      },
    ],
  },
  {
    slug: 'clinical-psychologist',
    category: 'clinician',
    title: 'Clinical Psychologist',
    shortTitle: 'Clinical Psychologist',
    badge: 'NACP / NPA Verified',
    regulatoryBody: 'Nigerian Association of Clinical Psychologists (NACP / NPA)',
    careMode: 'Protected 45-Min Scheduled Calendar Slots Only',
    pricingNote: '₦15,000 Standard • ₦7,500 14-Day Follow-Up',
    tagline:
      'Evidence-based psychotherapy, CBT, behavioural assessment, and structured mental health continuity led by NACP/NPA psychologists.',
    summary:
      'Clinical Psychologists verified under NACP / NPA deliver structured psychological assessment and ongoing therapy over scheduled 45-minute slots—paired with discounted 14-day continuity follow-ups and strict session privacy.',
    conditionsOrServices: [
      'Cognitive Behavioural Therapy (CBT) & structured psychotherapy plans',
      'Psychological assessment & behavioural formulation',
      'Panic, trauma, sleep & chronic-illness coping support',
      'Ongoing multi-session continuity via discounted follow-up slots',
      'Collaborative psychiatric or medical referral when warranted',
    ],
    howItWorksForPatients: [
      'Pass pre-booking safety triage and confirm NDPR & Telemedicine consent.',
      'Select a verified Clinical Psychologist and reserve a protected 45-minute calendar window.',
      'Receive 45m & 5m reminders and join via Video, Audio, or Chat directly in your browser.',
      'Continue ongoing therapy cleanly with recurring 14-day follow-up savings.',
    ],
    requirementsForProviders: [
      'Valid NACP / NPA registration number and clinical psychology graduate credentials.',
      'Dedicated weekly scheduled availability and vacation date-block management.',
      'Structured session note continuity while protecting therapy privacy.',
      'Verified Nigerian bank account for automated biweekly settlement.',
    ],
    experienceContribution:
      'Connects patients anywhere in Nigeria with specialist clinical psychologists through predictable scheduled slots, multi-modal access, and NDPR privacy.',
    faqs: [
      {
        question: 'Can I book the same Clinical Psychologist for recurring sessions?',
        answer:
          'Yes. You can browse that psychologist’s live weekly calendar slots and rebook follow-up sessions directly after each consultation.',
      },
      {
        question: 'Can I use Audio or Chat if my home isn’t private for Video?',
        answer:
          'Yes. Inside every scheduled room, you can switch cleanly between Video, Audio-only, and encrypted Text Chat.',
      },
    ],
  },
];

export const PARTNER_SPECIALTIES: SpecialtyCatalogItem[] = [
  {
    slug: 'retail-pharmacy',
    category: 'partner',
    title: 'Retail / Community Pharmacy',
    shortTitle: 'Retail Pharmacy',
    badge: 'PCN Registered Facility',
    regulatoryBody: 'Pharmacists Council of Nigeria (PCN)',
    careMode: '1-Input PAT-XXXX E-Prescription Counter Verification',
    pricingNote: '₦0 Beta Platform Fee • Direct Retail Counter Payment',
    tagline:
      'Verify authentic MDCN-stamped digital prescriptions by Patient ID, eliminate handwriting guesswork, and record counter dispensations cleanly.',
    summary:
      'Community and retail pharmacies use partner.mangahealthcare.com from any counter browser to look up active prescriptions by Patient ID (PAT-XXXX). Access stays strictly scoped to prescription rows and ordering clinician credentials.',
    conditionsOrServices: [
      'Structured e-prescription drug name, dosage, frequency & duration',
      'Prescribing doctor full name & verified MDCN license number',
      '1-click confirmation once medication is dispensed to patient',
      'Automatic NDPR access audit logging protecting counter staff',
      'Prescription-only scoping (lab requests & therapy notes stay hidden)',
    ],
    howItWorksForPatients: [
      'Receive your signed PDF E-Prescription and PAT-XXXX ID after consulting.',
      'Visit an accredited Manga partner pharmacy and present your PAT-XXXX.',
      'Pharmacist verifies authentic dosage instructions and dispenses medication directly.',
    ],
    requirementsForProviders: [
      'CAC Certificate of Incorporation / Business Name registration.',
      'Current year PCN Premises Registration License.',
      'Superintendent Pharmacist current Annual Practice License.',
      'Verified physical dispensary address, Nigerian State/LGA & operating hours.',
    ],
    experienceContribution:
      'Replaces blurry paper scripts with legible digital prescriptions and instant MDCN verification—driving zero-cost digital footfall for PCN pharmacies.',
    faqs: [
      {
        question: 'Do we need special pharmacy software or barcode scanners?',
        answer:
          'No. Any browser on a counter PC, laptop, or tablet lets verified staff enter PAT-XXXX and dispense cleanly.',
      },
      {
        question: 'Does Manga Healthcare take a commission from drug sales?',
        answer:
          'No. Patients settle medication purchases directly at your pharmacy counter, and Beta portal access carries zero subscription fee.',
      },
    ],
  },
  {
    slug: 'diagnostic-laboratory',
    category: 'partner',
    title: 'Diagnostic Laboratory',
    shortTitle: 'Diagnostic Laboratory',
    badge: 'MLSCN Accredited',
    regulatoryBody: 'Medical Laboratory Science Council of Nigeria (MLSCN)',
    careMode: 'Scoped Lab Requisition Lookup & Direct PDF Result Upload',
    pricingNote: '₦0 Beta Platform Fee • Direct Lab Counter Settlement',
    tagline:
      'Fetch physician laboratory requests by Patient ID without phone tag, run panels cleanly, and upload completed PDF reports straight to doctor & patient.',
    summary:
      'MLSCN-accredited laboratories inspect physician test requisitions via PAT-XXXX, verify the ordering doctor’s MDCN number, collect fees directly from walk-in patients, and upload signed result PDFs into the clinical record.',
    conditionsOrServices: [
      'Haematology, clinical chemistry, microbiology & malaria/typhoid test orders',
      'Scoped lookup showing active diagnostic lab requisitions only',
      'Direct browser upload of completed lab result PDFs back to the record',
      'Seamless trigger for patient 14-day clinician follow-up review',
      'Immutable NDPR audit logging on every lookup and upload',
    ],
    howItWorksForPatients: [
      'When your clinician orders blood, urine, or stool tests, carry your PAT-XXXX to a partner lab.',
      'Lab staff verifies exact requested panels immediately without calling the doctor.',
      'Completed PDF reports upload back into your Manga Health Records for follow-up review.',
    ],
    requirementsForProviders: [
      'CAC Incorporation & Tax/Facility legal identification.',
      'Active MLSCN Laboratory Accreditation Certificate.',
      'Lead Medical Laboratory Scientist current Annual Practice License.',
      'Facility State/LGA, sample collection hours & NDPR confidentiality consent.',
    ],
    experienceContribution:
      'Closes the last-mile diagnostic loop in Nigerian telemedicine—getting accurate lab PDFs back into the clinician’s hands fast.',
    faqs: [
      {
        question: 'Can a patient download their uploaded lab PDF too?',
        answer:
          'Yes. Once uploaded by the Diagnostic Lab, the result PDF appears cleanly inside both the patient’s records and the ordering clinician’s timeline.',
      },
      {
        question: 'What data can laboratory reception view during PAT-XXXX lookup?',
        answer:
          'Only diagnostic requisition data—retail prescriptions and confidential therapy notes remain strictly hidden.',
      },
    ],
  },
  {
    slug: 'radiology-center',
    category: 'partner',
    title: 'Radiology / Diagnostic Center',
    shortTitle: 'Radiology Center',
    badge: 'RRBN / State Imaging Cleared',
    regulatoryBody: 'Radiographers Registration Board (RRBN) & State MoH Clearance',
    careMode: 'Scoped Imaging Requisition Lookup & Report Upload',
    pricingNote: '₦0 Beta Platform Fee • Direct Facility Counter Settlement',
    tagline:
      'Access X-ray, ultrasound, CT, MRI, and cardiac diagnostic requisitions via PAT-XXXX and return signed radiology findings digitally.',
    summary:
      'Radiology and imaging centers authenticate via PRT-XXXX to view exact clinical scan indications ordered during remote consultations, eliminating unclear handwritten imaging slips and returning signed PDF findings digitally.',
    conditionsOrServices: [
      'X-ray, ultrasound, ECG, echocardiography & cross-sectional imaging orders',
      'Clinical indication context & ordering clinician MDCN details',
      'Direct upload of signed radiologist PDF reports back to encounter timeline',
      'Strictly scoped visibility isolating imaging orders from unrelated records',
      'NDPA / NDPR compliant audit logging on every access',
    ],
    howItWorksForPatients: [
      'Receive an imaging order during your teleconsultation and visit an accredited Radiology partner.',
      'Reception enters your PAT-XXXX to verify exact modality and clinical view requested.',
      'Signed imaging findings PDF uploads back to your record ahead of your review visit.',
    ],
    requirementsForProviders: [
      'CAC Registration & Diagnostic Center Operating Permit.',
      'RRBN / State Ministry of Health imaging facility clearance.',
      'Consultant Radiologist / Superintendent credential documentation.',
      'Modality schedule, State/LGA address & Partner NDPR consent.',
    ],
    experienceContribution:
      'Ensures Nigerian imaging facilities receive clear scan specifications and return crisp digital reports without film-envelope delays.',
    faqs: [
      {
        question: 'Are DICOM files required or PDF radiologist reports?',
        answer:
          'Completed radiologist findings PDF reports can be uploaded directly into the Partner Portal alongside matching order references.',
      },
      {
        question: 'Are imaging centers billed for using the Partner Portal?',
        answer:
          'No. Patients settle scan fees directly at your center, and Partner Portal usage carries zero software fees during Beta.',
      },
    ],
  },
  {
    slug: 'referral-hospital',
    category: 'partner',
    title: 'Referral Hospital / Clinic',
    shortTitle: 'Referral Hospital',
    badge: 'HEFAMAA / State MoH Tier',
    regulatoryBody: 'State Ministry of Health / HEFAMAA Registration',
    careMode: 'Full Clinical Referral Continuity Summary (Therapy Notes Shielded)',
    pricingNote: '₦0 Beta Platform Fee • Standard Hospital Billing',
    tagline:
      'The only partner tier authorized to view full clinical referral summaries, allergies, prescriptions, and labs for safe physical escalation.',
    summary:
      'When remote clinicians determine physical palpation, specialist consultation, or admission is needed, patients are referred to accredited hospitals and clinics. Using PAT-XXXX, outpatient teams inspect complete referral continuity without repeating baseline intake.',
    conditionsOrServices: [
      'Full referral clinical context: Assessment, Plan & specialist handoff notes',
      'Visible Severe Allergy alerts, blood group, genotype & active medications',
      'Prior e-prescriptions and diagnostic lab/imaging PDF attachments',
      'Private psychotherapy/counselling transcripts kept strictly shielded',
      'Clear separation from acute 112 ambulance triage redirects',
    ],
    howItWorksForPatients: [
      'When physical evaluation is clinically necessary, your doctor issues a structured hospital referral.',
      'Present your PAT-XXXX ID at an accredited Referral Hospital or Specialist Clinic.',
      'Receiving doctors access your bio-data, allergies, labs, and referral summary cleanly.',
    ],
    requirementsForProviders: [
      'CAC Certificate & active State Ministry of Health / HEFAMAA registration.',
      'Medical Director active MDCN Practicing License credential.',
      'Verified outpatient / referral contact line, State/LGA & intake hours.',
      'Signed Partner Confidentiality & NDPA / NDPR agreement.',
    ],
    experienceContribution:
      'Turns online-to-offline escalation into safe, seamless continuity so receiving hospital physicians never operate blindly.',
    faqs: [
      {
        question: 'Why do Referral Hospitals get broader record access than Pharmacies?',
        answer:
          'Hospital clinicians conducting physical examinations need full allergy, diagnostic, medication, and assessment context—whereas pharmacies only need prescription lines.',
      },
      {
        question: 'Do Referral Hospitals pay a commission per referred patient?',
        answer:
          'No. There are zero subscription fees or referral commissions during Beta.',
      },
    ],
  },
];

export const ALL_SPECIALTIES: SpecialtyCatalogItem[] = [
  ...CLINICIAN_SPECIALTIES,
  ...PARTNER_SPECIALTIES,
];

export type ResourceLinkItem =
  | {
      key: string;
      label: string;
      desc: string;
      kind: 'local';
      subPath: string;
      icon: React.ComponentType<{ className?: string }>;
    }
  | {
      key: string;
      label: string;
      desc: string;
      kind: 'surface';
      surface: PortalSurface;
      subPath: string;
      icon: React.ComponentType<{ className?: string }>;
    };

export const RESOURCE_LINKS: ResourceLinkItem[] = [
  {
    key: 'how-it-works',
    label: 'How it works',
    desc: 'Step-by-step walkthrough from safety triage to prescription fulfillment.',
    kind: 'local',
    subPath: '/how-it-works',
    icon: Compass,
  },
  {
    key: 'about',
    label: 'About Us',
    desc: 'Clinical governance, pre-payment safety philosophy, and Nigerian access mission.',
    kind: 'local',
    subPath: '/about',
    icon: Info,
  },
  {
    key: 'blog',
    label: 'Blogs',
    desc: 'Physician-authored guides, mental health perspectives, and platform updates.',
    kind: 'surface',
    surface: 'blog',
    subPath: '/',
    icon: Newspaper,
  },
  {
    key: 'help',
    label: 'Help Centre',
    desc: 'Step-by-step guides for OTP login, triage, Paystack checkout, and PAT-XXXX.',
    kind: 'surface',
    surface: 'help',
    subPath: '/',
    icon: MessageCircle,
  },
  {
    key: 'faq',
    label: 'FAQs',
    desc: 'Clear answers tailored to patients, doctors, locums, and partner facilities.',
    kind: 'local',
    subPath: '/faq',
    icon: HelpCircle,
  },
  {
    key: 'contact',
    label: 'Contact Support',
    desc: 'Reach Manga Operations, clinician onboarding, or partner compliance desks.',
    kind: 'local',
    subPath: '/contact',
    icon: Headset,
  },
];

export function getFeaturesForSurface(surface: MarketingFeatureSurface): FeatureCatalogItem[] {
  if (surface === 'doctor') return DOCTOR_FEATURES;
  if (surface === 'partner') return PARTNER_FEATURES;
  return PATIENT_FEATURES;
}

export function findFeatureBySlug(
  surface: MarketingFeatureSurface,
  slug: string,
): FeatureCatalogItem | undefined {
  return getFeaturesForSurface(surface).find((f) => f.slug === slug);
}

export function findSpecialtyBySlug(
  slug: string,
  categoryFilter?: SpecialtyCategory,
): SpecialtyCatalogItem | undefined {
  const pool =
    categoryFilter === 'clinician'
      ? CLINICIAN_SPECIALTIES
      : categoryFilter === 'partner'
      ? PARTNER_SPECIALTIES
      : ALL_SPECIALTIES;
  return pool.find((s) => s.slug === slug);
}
