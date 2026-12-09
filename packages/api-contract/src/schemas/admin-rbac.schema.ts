import { z } from 'zod';

/**
 * 6-Role Admin Portal RBAC Hierarchy (NDPR & MDCN Clinical Governance)
 */
export const AdminRoleEnum = z.enum([
  'SUPER_ADMIN',
  'CLINICAL_DIRECTOR',
  'OPS_MANAGER',
  'FINANCE_ADMIN',
  'COMPLIANCE_AUDITOR',
  'SUPPORT_AGENT',
]);
export type AdminRole = z.infer<typeof AdminRoleEnum>;

export const AdminPermissionEnum = z.enum([
  // 1. Dashboard
  'dashboard:view_overview',
  'dashboard:view_financial_kpis',
  // 2. Users & Onboarding
  'users:view_directory',
  'users:view_sensitive_phi',
  'users:onboard_patient',
  'users:onboard_clinician',
  'users:onboard_partner',
  'users:edit_profile',
  'users:suspend_activate',
  'users:delete_permanently',
  // 3. Live Activity Feed
  'activity:view_stream',
  'activity:export_stream',
  // 4. Verifications
  'verifications:view_queue',
  'verifications:approve_clinician',
  'verifications:issue_locum_id',
  'verifications:approve_partner',
  'verifications:revoke_verification',
  // 5. Compliance & Audit
  'compliance:view_emergency_logs',
  'compliance:resolve_emergency_followup',
  'compliance:view_ndpr_audit_log',
  'compliance:export_regulatory_reports',
  // 6. Bookings Management & Disputes
  'bookings:view_all',
  'bookings:manage_queue_reassign',
  'bookings:cancel_booking',
  'bookings:view_disputes',
  'bookings:resolve_dispute_refund',
  // 7. Support & Tickets
  'support:view_tickets',
  'support:reply_assign_tickets',
  'support:close_escalate_tickets',
  // 8. Locations & Lines
  'locations:view_config',
  'locations:manage_states_lines',
  // 9. Communications
  'comms:view_history',
  'comms:send_targeted_alerts',
  'comms:publish_global_announcements',
  // 10. Revenue & Analytics
  'analytics:view_usage_metrics',
  'analytics:view_revenue_financials',
  'analytics:manage_biweekly_payouts',
  // 11. Team & Access
  'team:view_staff',
  'team:invite_manage_staff',
  'team:configure_rbac_policies',
]);
export type AdminPermission = z.infer<typeof AdminPermissionEnum>;

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = Object.values(
  AdminPermissionEnum.enum,
) as AdminPermission[];

export const ADMIN_ROLE_METADATA: Record<
  AdminRole,
  { displayName: string; shortLabel: string; description: string; defaultRoute: string }
> = {
  SUPER_ADMIN: {
    displayName: 'Super Admin',
    shortLabel: 'Head Role',
    description:
      'Ultimate authority across all 11 Admin sections, financial approvals, staff role assignment, and compliance exports.',
    defaultRoute: '/',
  },
  CLINICAL_DIRECTOR: {
    displayName: 'Clinical Governance & Vetting Lead',
    shortLabel: 'Clinical Lead',
    description:
      'Oversees MDCN clinician verification, PCN/HEFAMAA partner facility vetting, emergency triage reviews, and clinical quality.',
    defaultRoute: '/doctors',
  },
  OPS_MANAGER: {
    displayName: 'Operations & Queue Manager',
    shortLabel: 'Operations',
    description:
      'Manages daily platform operations: user onboarding, live queue monitoring, urgent locum dispatch, bookings, and regional lines.',
    defaultRoute: '/',
  },
  FINANCE_ADMIN: {
    displayName: 'Finance & Payout Officer',
    shortLabel: 'Finance',
    description:
      'Manages consultation revenue analytics, Paystack/Flutterwave payment reconciliation, refunds, and biweekly clinician payouts.',
    defaultRoute: '/analytics',
  },
  COMPLIANCE_AUDITOR: {
    displayName: 'NDPR & Compliance Auditor',
    shortLabel: 'Auditor',
    description:
      'Read-only regulatory oversight across emergency triage redirects, immutable NDPR audit logs, consent records, and verification dossiers.',
    defaultRoute: '/redirects',
  },
  SUPPORT_AGENT: {
    displayName: 'Customer & Partner Support',
    shortLabel: 'Support',
    description:
      'Handles frontline tickets, booking inquiries, OTP/account assistance, and patient onboarding without payout execution.',
    defaultRoute: '/support',
  },
};

export const ADMIN_PERMISSION_GROUPS: Array<{
  section: string;
  items: Array<{ key: AdminPermission; label: string }>;
}> = [
  {
    section: '1. Dashboard',
    items: [
      { key: 'dashboard:view_overview', label: 'View Operational KPIs & Live Queue Overview' },
      { key: 'dashboard:view_financial_kpis', label: 'View Revenue & Payout Summary KPIs' },
    ],
  },
  {
    section: '2. Users & Onboarding',
    items: [
      { key: 'users:view_directory', label: 'View Users Directory (Patients, Doctors, Partners)' },
      { key: 'users:view_sensitive_phi', label: 'View Sensitive Patient Medical Bio-Data (Audited)' },
      { key: 'users:onboard_patient', label: 'Onboard New Patient (PAT-XXXX)' },
      { key: 'users:onboard_clinician', label: 'Onboard New Doctor / Therapist / Locum' },
      { key: 'users:onboard_partner', label: 'Onboard New Partner Facility (PRT-XXXX)' },
      { key: 'users:edit_profile', label: 'Edit User Profile Details' },
      { key: 'users:suspend_activate', label: 'Suspend or Reactivate User Accounts' },
      { key: 'users:delete_permanently', label: 'Hard-Delete Non-Clinical Accounts' },
    ],
  },
  {
    section: '3. Live Activity Feed',
    items: [
      { key: 'activity:view_stream', label: 'View Real-Time Activity Stream' },
      { key: 'activity:export_stream', label: 'Export Activity Logs (CSV/JSON)' },
    ],
  },
  {
    section: '4. Verifications',
    items: [
      { key: 'verifications:view_queue', label: 'View Pending MDCN & Partner Vetting Queue' },
      { key: 'verifications:approve_clinician', label: 'Approve / Reject Doctor MDCN Licenses' },
      { key: 'verifications:issue_locum_id', label: 'Issue Urgent Locum IDs (LOC-XXXX)' },
      { key: 'verifications:approve_partner', label: 'Approve / Reject Partner Facilities' },
      { key: 'verifications:revoke_verification', label: 'Revoke Active Verification Status' },
    ],
  },
  {
    section: '5. Compliance & Audit',
    items: [
      { key: 'compliance:view_emergency_logs', label: 'View Emergency Triage Redirect Logs' },
      { key: 'compliance:resolve_emergency_followup', label: 'Mark Emergency Redirects Reviewed' },
      { key: 'compliance:view_ndpr_audit_log', label: 'View Immutable NDPR Audit Trail' },
      { key: 'compliance:export_regulatory_reports', label: 'Export NDPR & MDCN Regulatory Reports' },
    ],
  },
  {
    section: '6. Bookings Management',
    items: [
      { key: 'bookings:view_all', label: 'View All Bookings & Instant Queue' },
      { key: 'bookings:manage_queue_reassign', label: 'Reassign Doctor to Waiting Booking' },
      { key: 'bookings:cancel_booking', label: 'Cancel Unstarted Bookings' },
      { key: 'bookings:view_disputes', label: 'View Booking & Payment Disputes' },
      { key: 'bookings:resolve_dispute_refund', label: 'Approve & Trigger Refunds / Credits' },
    ],
  },
  {
    section: '7. Support & Tickets',
    items: [
      { key: 'support:view_tickets', label: 'View Inbound Support Tickets' },
      { key: 'support:reply_assign_tickets', label: 'Reply & Email Support Feedback' },
      { key: 'support:close_escalate_tickets', label: 'Close & Escalate Support Tickets' },
    ],
  },
  {
    section: '8. Locations & Lines',
    items: [
      { key: 'locations:view_config', label: 'View Service States & Ambulance Lines' },
      { key: 'locations:manage_states_lines', label: 'Add/Deactivate States & Edit Helpline Lines' },
    ],
  },
  {
    section: '9. Communications',
    items: [
      { key: 'comms:view_history', label: 'View Broadcast History' },
      { key: 'comms:send_targeted_alerts', label: 'Send Targeted Alerts / Locum Surge Broadcasts' },
      { key: 'comms:publish_global_announcements', label: 'Publish Platform-Wide Announcements' },
    ],
  },
  {
    section: '10. Revenue & Analytics',
    items: [
      { key: 'analytics:view_usage_metrics', label: 'View Clinical Volume & Usage Metrics' },
      { key: 'analytics:view_revenue_financials', label: 'View Gross Revenue & Gateway Fees' },
      { key: 'analytics:manage_biweekly_payouts', label: 'Approve & Mark Biweekly Payouts Paid' },
    ],
  },
  {
    section: '11. Team & Access',
    items: [
      { key: 'team:view_staff', label: 'View Internal Admin Staff Directory' },
      { key: 'team:invite_manage_staff', label: 'Invite Staff, Assign Roles & Suspend Access' },
      { key: 'team:configure_rbac_policies', label: 'Configure RBAC Policies & Security Settings' },
    ],
  },
];

export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: ALL_ADMIN_PERMISSIONS,
  CLINICAL_DIRECTOR: [
    'dashboard:view_overview',
    'users:view_directory',
    'users:view_sensitive_phi',
    'users:onboard_clinician',
    'users:onboard_partner',
    'users:edit_profile',
    'users:suspend_activate',
    'activity:view_stream',
    'verifications:view_queue',
    'verifications:approve_clinician',
    'verifications:issue_locum_id',
    'verifications:approve_partner',
    'verifications:revoke_verification',
    'compliance:view_emergency_logs',
    'compliance:resolve_emergency_followup',
    'compliance:view_ndpr_audit_log',
    'compliance:export_regulatory_reports',
    'bookings:view_all',
    'bookings:manage_queue_reassign',
    'bookings:cancel_booking',
    'bookings:view_disputes',
    'support:view_tickets',
    'support:reply_assign_tickets',
    'support:close_escalate_tickets',
    'locations:view_config',
    'locations:manage_states_lines',
    'comms:view_history',
    'comms:send_targeted_alerts',
    'analytics:view_usage_metrics',
    'team:view_staff',
  ],
  OPS_MANAGER: [
    'dashboard:view_overview',
    'users:view_directory',
    'users:onboard_patient',
    'users:onboard_clinician',
    'users:onboard_partner',
    'users:edit_profile',
    'users:suspend_activate',
    'activity:view_stream',
    'activity:export_stream',
    'verifications:view_queue',
    'verifications:issue_locum_id',
    'verifications:approve_partner',
    'compliance:view_emergency_logs',
    'compliance:resolve_emergency_followup',
    'bookings:view_all',
    'bookings:manage_queue_reassign',
    'bookings:cancel_booking',
    'bookings:view_disputes',
    'support:view_tickets',
    'support:reply_assign_tickets',
    'support:close_escalate_tickets',
    'locations:view_config',
    'locations:manage_states_lines',
    'comms:view_history',
    'comms:send_targeted_alerts',
    'analytics:view_usage_metrics',
    'team:view_staff',
  ],
  FINANCE_ADMIN: [
    'dashboard:view_overview',
    'dashboard:view_financial_kpis',
    'users:view_directory',
    'activity:view_stream',
    'bookings:view_all',
    'bookings:view_disputes',
    'bookings:resolve_dispute_refund',
    'support:view_tickets',
    'support:reply_assign_tickets',
    'support:close_escalate_tickets',
    'analytics:view_usage_metrics',
    'analytics:view_revenue_financials',
    'analytics:manage_biweekly_payouts',
  ],
  COMPLIANCE_AUDITOR: [
    'dashboard:view_overview',
    'dashboard:view_financial_kpis',
    'users:view_directory',
    'users:view_sensitive_phi',
    'activity:view_stream',
    'activity:export_stream',
    'verifications:view_queue',
    'compliance:view_emergency_logs',
    'compliance:view_ndpr_audit_log',
    'compliance:export_regulatory_reports',
    'locations:view_config',
    'comms:view_history',
    'analytics:view_usage_metrics',
    'analytics:view_revenue_financials',
    'team:view_staff',
  ],
  SUPPORT_AGENT: [
    'dashboard:view_overview',
    'users:view_directory',
    'users:onboard_patient',
    'activity:view_stream',
    'bookings:view_all',
    'bookings:view_disputes',
    'support:view_tickets',
    'support:reply_assign_tickets',
    'support:close_escalate_tickets',
    'locations:view_config',
    'comms:view_history',
  ],
};

/**
 * Normalize legacy role names (e.g. CLINICAL_VERIFIER, OPS_DISPATCH) into the 6-role model
 */
export function normalizeAdminRole(rawRole?: string | null): AdminRole {
  const key = (rawRole || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (key === 'CLINICAL_VERIFIER') return 'CLINICAL_DIRECTOR';
  if (key === 'OPS_DISPATCH') return 'OPS_MANAGER';
  if ((AdminRoleEnum.options as readonly string[]).includes(key)) {
    return key as AdminRole;
  }
  return 'SUPPORT_AGENT';
}

export function hasAdminPermission(
  role: string | null | undefined,
  required: AdminPermission | AdminPermission[],
  customPermissions?: string[] | null,
): boolean {
  const normalizedRole = normalizeAdminRole(role);
  if (normalizedRole === 'SUPER_ADMIN') return true;

  const roleSet = new Set<string>([
    ...(ADMIN_ROLE_PERMISSIONS[normalizedRole] || []),
    ...(Array.isArray(customPermissions) ? customPermissions : []),
  ]);
  const requiredList = Array.isArray(required) ? required : [required];
  return requiredList.some((perm) => roleSet.has(perm));
}
