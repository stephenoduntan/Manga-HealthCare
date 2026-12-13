import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminPermissionGuard } from '../common/guards/admin-permission.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RequireAdminPermission } from '../common/decorators/admin-permission.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('api/v1/admin')
@UseGuards(JwtAuthGuard, RolesGuard, AdminPermissionGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('live-ops')
  @RequireAdminPermission('dashboard:view_overview')
  async getLiveOps() {
    return this.adminService.getLiveOps();
  }

  @Post('locums/dispatch')
  @RequireAdminPermission('verifications:issue_locum_id')
  @HttpCode(HttpStatus.CREATED)
  async dispatchLocum(
    @CurrentUser('id') adminUserId: string,
    @Body()
    body: {
      name: string;
      phone: string;
      email?: string;
      mdcn_license_number: string;
      specialty?: string;
    },
  ) {
    return this.adminService.dispatchUrgentLocum(body, adminUserId);
  }

  @Get('verifications/pending')
  @RequireAdminPermission('verifications:view_queue')
  async getPendingVerifications(@Query('include_all') includeAll?: string) {
    return this.adminService.getPendingDoctors(includeAll === 'true');
  }

  @Get('doctors/pending')
  @RequireAdminPermission('verifications:view_queue')
  async getPendingDoctors(@Query('include_all') includeAll?: string) {
    return this.adminService.getPendingDoctors(includeAll === 'true');
  }

  @Patch('verifications/partners/:partnerId')
  @RequireAdminPermission('verifications:approve_partner')
  async verifyOrRejectPartner(
    @Param('partnerId') partnerId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { status: 'VERIFIED' | 'REJECTED'; reason?: string },
  ) {
    return this.adminService.verifyOrRejectPartner(
      partnerId,
      adminUserId,
      body?.status || 'VERIFIED',
      body?.reason,
    );
  }

  @Get('verifications/partners')
  @RequireAdminPermission('verifications:view_queue')
  async getPendingPartners() {
    return this.adminService.getPendingPartners();
  }

  @Patch('verifications/:doctorId')
  @RequireAdminPermission('verifications:approve_clinician')
  async verifyOrRejectDoctor(
    @Param('doctorId') doctorId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { status: 'VERIFIED' | 'REJECTED'; reason?: string },
  ) {
    if (body?.status === 'REJECTED') {
      return this.adminService.rejectDoctor(doctorId, adminUserId, body.reason);
    }
    return this.adminService.approveDoctor(doctorId, adminUserId);
  }

  @Get('staff')
  @RequireAdminPermission('team:view_staff')
  async listAdminStaff() {
    return this.adminService.listAdminStaff();
  }

  @Post('staff/invite')
  @RequireAdminPermission('team:invite_manage_staff')
  @HttpCode(HttpStatus.CREATED)
  async inviteAdminStaff(
    @CurrentUser() adminUser: any,
    @Body()
    body: {
      name: string;
      email: string;
      rbac_role: string;
      permissions?: string[];
    },
  ) {
    return this.adminService.inviteAdminStaff(adminUser, body);
  }

  @Patch('staff/:userId')
  @RequireAdminPermission('team:invite_manage_staff', 'team:configure_rbac_policies')
  async updateAdminStaff(
    @CurrentUser() adminUser: any,
    @Param('userId') userId: string,
    @Body() body: { rbac_role?: string; permissions?: string[]; is_active?: boolean },
  ) {
    return this.adminService.updateAdminStaff(adminUser, userId, body);
  }

  @Post('doctors/:id/approve')
  @RequireAdminPermission('verifications:approve_clinician')
  @HttpCode(HttpStatus.OK)
  async approveDoctor(
    @Param('id') doctorId: string,
    @CurrentUser('id') adminUserId: string,
  ) {
    return this.adminService.approveDoctor(doctorId, adminUserId);
  }

  @Get('compliance/emergency-redirects')
  @RequireAdminPermission('compliance:view_emergency_logs')
  async getComplianceEmergencyRedirects() {
    return this.adminService.getTriageLogs();
  }

  @Get('triage-logs')
  @RequireAdminPermission('compliance:view_emergency_logs')
  async getTriageLogs() {
    return this.adminService.getTriageLogs();
  }

  @Get('compliance/audit-trail')
  @RequireAdminPermission('compliance:view_ndpr_audit_log')
  async getAuditTrail(@Query('limit') limit?: string) {
    return this.adminService.getAuditTrail(limit ? Number(limit) : 100);
  }

  @Get('analytics')
  @RequireAdminPermission('analytics:view_usage_metrics', 'analytics:view_revenue_financials')
  async getAnalytics() {
    return this.adminService.getAnalytics();
  }

  @Get('bookings')
  @RequireAdminPermission('bookings:view_all', 'bookings:view_disputes')
  async getBookingsForInspection(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getBookingsForInspection(q, limit ? Number(limit) : 50);
  }

  @Post('disputes/:bookingId/resolve')
  @RequireAdminPermission('bookings:resolve_dispute_refund', 'bookings:manage_queue_reassign')
  @HttpCode(HttpStatus.OK)
  async resolveDispute(
    @Param('bookingId') bookingId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { action: 'REFUND' | 'REASSIGN'; new_doctor_id?: string; note?: string },
  ) {
    return this.adminService.resolveDispute(bookingId, adminUserId, body);
  }

  @Get('queue/alerts')
  async getQueueAlerts() {
    return this.adminService.getQueueAlerts();
  }

  @Post('users/onboard')
  @RequireAdminPermission('users:onboard_patient', 'users:onboard_clinician', 'users:onboard_partner')
  @HttpCode(HttpStatus.CREATED)
  async onboardUser(@CurrentUser('id') adminUserId: string, @Body() body: any) {
    return this.adminService.onboardUser(adminUserId, body);
  }

  @Get('users')
  @RequireAdminPermission('users:view_directory')
  async listUsersDirectory(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.listUsersDirectory({
      role,
      status,
      q,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 25,
    });
  }

  @Patch('users/:userId/status')
  @RequireAdminPermission('users:suspend_activate', 'users:delete_permanently')
  async updateUserStatus(
    @Param('userId') userId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { action: any; reason?: string },
  ) {
    return this.adminService.updateUserStatus(userId, adminUserId, body);
  }

  @Get('users/:userId/details')
  @RequireAdminPermission('users:view_directory')
  async getUserDetails(@Param('userId') userId: string) {
    return this.adminService.getUserDetails(userId);
  }

  @Post('users/:userId/message')
  @RequireAdminPermission('comms:send_targeted_alerts', 'support:reply_assign_tickets')
  @HttpCode(HttpStatus.OK)
  async sendDirectUserMessage(
    @Param('userId') userId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { subject?: string; message: string },
  ) {
    return this.adminService.sendDirectUserMessage(userId, adminUserId, body);
  }

  @Get('activity-feed')
  @RequireAdminPermission('activity:view_stream')
  async getActivityFeed(
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getActivityFeed(category, limit ? Number(limit) : 50);
  }

  @Get('activity-stream')
  @RequireAdminPermission('activity:view_stream')
  async getActivityStream(
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getActivityFeed(category, limit ? Number(limit) : 50);
  }

  @Post('verifications/:profileId/feedback')
  @RequireAdminPermission('verifications:approve_clinician', 'verifications:approve_partner')
  @HttpCode(HttpStatus.OK)
  async sendVerificationFeedback(
    @Param('profileId') profileId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { entity_type: 'DOCTOR' | 'PARTNER'; subject?: string; message: string },
  ) {
    return this.adminService.sendVerificationFeedback(profileId, adminUserId, body);
  }

  @Get('locations')
  @RequireAdminPermission('locations:view_config')
  async listLocations() {
    return this.adminService.listServiceLocations();
  }

  @Post('locations')
  @RequireAdminPermission('locations:manage_states_lines')
  @HttpCode(HttpStatus.CREATED)
  async createLocation(
    @CurrentUser('id') adminUserId: string,
    @Body()
    body: {
      state: string;
      cities?: string[] | string;
      is_active?: boolean;
      emergency_number?: string;
      ambulance_number?: string;
    },
  ) {
    return this.adminService.createServiceLocation(adminUserId, body);
  }

  @Patch('locations/general')
  @RequireAdminPermission('locations:manage_states_lines')
  async updateGeneralEmergencyLines(
    @CurrentUser('id') adminUserId: string,
    @Body() body: { emergency_number: string; ambulance_number: string },
  ) {
    return this.adminService.updateGeneralEmergencyLines(adminUserId, body);
  }

  @Patch('locations/:locationId')
  @RequireAdminPermission('locations:manage_states_lines')
  async updateLocation(
    @Param('locationId') locationId: string,
    @CurrentUser('id') adminUserId: string,
    @Body()
    body: {
      is_active?: boolean;
      cities?: string[] | string;
      emergency_number?: string | null;
      ambulance_number?: string | null;
    },
  ) {
    return this.adminService.updateServiceLocation(locationId, adminUserId, body);
  }

  @Get('support/tickets')
  @RequireAdminPermission('support:view_tickets')
  async listSupportTickets(
    @Query('status') status?: string,
    @Query('q') q?: string,
  ) {
    return this.adminService.listSupportTickets(status, q);
  }

  @Post('support/tickets/:ticketId/reply')
  @RequireAdminPermission('support:reply_assign_tickets', 'support:close_escalate_tickets')
  @HttpCode(HttpStatus.OK)
  async replySupportTicket(
    @Param('ticketId') ticketId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { message: string; status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' },
  ) {
    return this.adminService.replySupportTicket(ticketId, adminUserId, body);
  }

  @Get('communications')
  @RequireAdminPermission('comms:view_history')
  async listCommunications(
    @Query('audience') audience?: string,
    @Query('type') type?: string,
  ) {
    return this.adminService.listCommunications(audience, type);
  }

  @Post('communications')
  @RequireAdminPermission('comms:send_targeted_alerts', 'comms:publish_global_announcements')
  @HttpCode(HttpStatus.CREATED)
  async createCommunication(
    @CurrentUser('id') adminUserId: string,
    @Body()
    body: {
      title: string;
      message: string;
      type?: 'ANNOUNCEMENT' | 'ALERT' | 'NOTIFICATION';
      target_audience?: 'ALL' | 'PATIENT' | 'DOCTOR' | 'PARTNER';
      send_email?: boolean;
      is_active?: boolean;
    },
  ) {
    return this.adminService.createCommunication(adminUserId, body);
  }

  @Patch('communications/:id')
  @RequireAdminPermission('comms:publish_global_announcements')
  async updateCommunication(
    @Param('id') id: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { is_active?: boolean; title?: string; message?: string },
  ) {
    return this.adminService.updateCommunication(id, adminUserId, body);
  }

  @Delete('communications/:id')
  @RequireAdminPermission('comms:publish_global_announcements')
  async deleteCommunication(@Param('id') id: string) {
    return this.adminService.deleteCommunication(id);
  }

  @Get('me/profile')
  async getMyProfile(@CurrentUser('id') adminUserId: string) {
    return this.adminService.getMyAdminProfile(adminUserId);
  }

  @Patch('me/profile')
  async updateMyProfile(
    @CurrentUser('id') adminUserId: string,
    @Body() body: { phone?: string; gender?: string | null },
  ) {
    return this.adminService.updateMyAdminProfile(adminUserId, body);
  }

  @Patch('me/notifications')
  async updateMyNotifications(
    @CurrentUser('id') adminUserId: string,
    @Body() body: { notification_preferences?: Record<string, boolean> },
  ) {
    return this.adminService.updateMyAdminNotifications(
      adminUserId,
      body?.notification_preferences || (body as unknown as Record<string, boolean>),
    );
  }

  @Get('pricing-config')
  async getPricingConfig() {
    return this.adminService.getPlatformPricingConfig();
  }

  @Put('pricing-config')
  @RequireAdminPermission('analytics:manage_biweekly_payouts')
  async updatePricingConfig(
    @CurrentUser('id') adminUserId: string,
    @Body()
    body: {
      general_consultation_fee?: number;
      general_followup_fee?: number;
      mental_health_consultation_fee?: number;
      mental_health_followup_fee?: number;
      platform_commission_percent?: number;
    },
  ) {
    return this.adminService.updatePlatformPricingConfig(adminUserId, body);
  }
}
