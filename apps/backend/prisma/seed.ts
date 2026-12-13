import { PrismaClient, Role, VerificationStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding MANGA HEALTHCARE database...');

  const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || 'admin@mangahealthcare.com')
    .trim()
    .toLowerCase();

  // 1. Primary Super Admin (First Admin User — manages invites & RBAC)
  const superAdmin = await prisma.user.upsert({
    where: { public_id: 'ADM-0001' },
    update: {
      email: superAdminEmail,
      name: 'Manga Super Admin',
      onboarding_tour_completed: true,
    },
    create: {
      public_id: 'ADM-0001',
      role: Role.ADMIN,
      name: 'Manga Super Admin',
      phone: '+2348000000001',
      email: superAdminEmail,
      auth_id: 'seed_admin_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      consent_accepted_at: new Date(),
    },
  });

  await prisma.adminProfile.upsert({
    where: { user_id: superAdmin.id },
    update: {
      rbac_role: 'SUPER_ADMIN',
      permissions: ['manage_admins', 'live_ops', 'verify_providers', 'compliance', 'disputes', 'analytics'],
      is_active: true,
    },
    create: {
      user_id: superAdmin.id,
      rbac_role: 'SUPER_ADMIN',
      permissions: ['manage_admins', 'live_ops', 'verify_providers', 'compliance', 'disputes', 'analytics'],
      is_active: true,
    },
  });

  // Secondary Ops Admin account
  const opsAdmin = await prisma.user.upsert({
    where: { public_id: 'ADM-0002' },
    update: {
      email: 'ops@mangahealthcare.com',
      onboarding_tour_completed: true,
    },
    create: {
      public_id: 'ADM-0002',
      role: Role.ADMIN,
      name: 'Manga Operations Dispatch',
      phone: '+2348000000011',
      email: 'ops@mangahealthcare.com',
      auth_id: 'seed_admin_002',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      consent_accepted_at: new Date(),
    },
  });

  await prisma.adminProfile.upsert({
    where: { user_id: opsAdmin.id },
    update: {
      rbac_role: 'OPS_DISPATCH',
      permissions: ['live_ops', 'analytics'],
      invited_by_user_id: superAdmin.id,
      is_active: true,
    },
    create: {
      user_id: opsAdmin.id,
      rbac_role: 'OPS_DISPATCH',
      permissions: ['live_ops', 'analytics'],
      invited_by_user_id: superAdmin.id,
      is_active: true,
    },
  });

  // 2. Verified General Practitioner
  await prisma.user.upsert({
    where: { public_id: 'DOC-1001' },
    update: { onboarding_tour_completed: true },
    create: {
      public_id: 'DOC-1001',
      role: Role.DOCTOR,
      name: 'Dr. Chioma Adebayo',
      phone: '+2348000000002',
      email: 'chioma.adebayo@mangahealthcare.com',
      auth_id: 'seed_doc_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      doctor_profile: {
        create: {
          specialty: 'Family Medicine',
          is_locum: false,
          mdcn_license_number: 'MDCN-78901',
          medical_degree_details: 'MBBS (University of Lagos), FWACP',
          years_experience: 9,
          profile_completed: true,
          verification_status: VerificationStatus.VERIFIED,
          is_online: true,
          languages: ['English', 'Yoruba', 'Igbo'],
          consultation_fee: 10000,
          followup_fee: 5000,
          availability_schedule: {
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            shift_hours: '09:00 AM - 05:00 PM (WAT)',
          },
        },
      },
    },
  });

  // 3. Verified On-Demand Locum Doctor
  await prisma.user.upsert({
    where: { public_id: 'LOC-9941' },
    update: { onboarding_tour_completed: true },
    create: {
      public_id: 'LOC-9941',
      role: Role.LOCUM,
      name: 'Dr. Chidi Sani Olusola',
      phone: '+2348000000003',
      email: 'chidi.sani@mangahealthcare.com',
      auth_id: 'seed_locum_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      doctor_profile: {
        create: {
          specialty: 'General Practice & Emergency Medicine',
          is_locum: true,
          mdcn_license_number: 'MDCN-78320',
          medical_degree_details: 'MBBS (University of Ibadan), FWACS',
          years_experience: 8,
          profile_completed: true,
          verification_status: VerificationStatus.VERIFIED,
          is_online: true,
          languages: ['English', 'Igbo'],
          consultation_fee: 10000,
          followup_fee: 5000,
          availability_schedule: {
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            shift_hours: '09:00 AM - 05:00 PM (WAT)',
          },
        },
      },
    },
  });

  // 4. Verified Mental Health Therapist
  await prisma.user.upsert({
    where: { public_id: 'DOC-2001' },
    update: { onboarding_tour_completed: true },
    create: {
      public_id: 'DOC-2001',
      role: Role.THERAPIST,
      name: 'Dr. Tolu Adeyemi',
      phone: '+2348000000004',
      email: 'tolu.adeyemi@mangahealthcare.com',
      auth_id: 'seed_therapist_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      doctor_profile: {
        create: {
          specialty: 'Mental Health & Therapy',
          is_locum: false,
          mdcn_license_number: 'MDCN-55102',
          medical_degree_details: 'MBBS, MSc Clinical Psychiatry',
          years_experience: 7,
          profile_completed: true,
          verification_status: VerificationStatus.VERIFIED,
          is_online: false,
          languages: ['English', 'Yoruba'],
          consultation_fee: 15000,
          followup_fee: 7500,
          availability_schedule: {
            days: ['Monday', 'Wednesday', 'Friday'],
            shift_hours: '10:00 AM - 04:00 PM (WAT)',
          },
        },
      },
    },
  });

  // 5. Verified Partner Pharmacy
  const partnerUser = await prisma.user.upsert({
    where: { public_id: 'PRT-0101' },
    update: { onboarding_tour_completed: true },
    create: {
      public_id: 'PRT-0101',
      role: Role.PARTNER,
      name: 'MedPlus Pharmacy Victoria Island',
      phone: '+2348000000005',
      email: 'vi-dispensary@medplus.ng',
      auth_id: 'seed_partner_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
    },
  });

  await prisma.partnerProfile.upsert({
    where: { user_id: partnerUser.id },
    update: {
      profile_completed: true,
      verification_status: VerificationStatus.VERIFIED,
    },
    create: {
      user_id: partnerUser.id,
      facility_name: 'MedPlus Pharmacy Victoria Island',
      facility_type: 'PHARMACY',
      license_number: 'PCN-LAG-88412',
      address: '14 Adeola Odeku Street, Victoria Island',
      city: 'Lagos',
      state: 'Lagos',
      contact_person: 'Pharm. Funke Adeoye',
      profile_completed: true,
      verification_status: VerificationStatus.VERIFIED,
      availability_schedule: {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        shift_hours: '08:00 AM - 09:00 PM (WAT)',
      },
    },
  });

  // 6. Sample Consented Patient
  await prisma.user.upsert({
    where: { public_id: 'PAT-48291' },
    update: { onboarding_tour_completed: true },
    create: {
      public_id: 'PAT-48291',
      role: Role.PATIENT,
      name: 'Amaka Fatima Adeleke',
      phone: '+2348012345678',
      email: 'amaka.adeleke@example.com',
      auth_id: 'seed_patient_001',
      telemedicine_consent: true,
      ndpr_consent: true,
      onboarding_tour_completed: true,
      consent_accepted_at: new Date(),
      patient_profile: {
        create: {
          preferred_languages: ['English', 'Pidgin'],
          allergies: ['Penicillin'],
          existing_conditions: ['Mild seasonal asthma'],
          current_medications: ['Salbutamol inhaler PRN'],
        },
      },
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
