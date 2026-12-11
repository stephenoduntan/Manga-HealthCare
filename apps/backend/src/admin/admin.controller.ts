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
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('api/v1/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('live-ops')
  async getLiveOps() {
    return this.adminService.getLiveOps();
  }

  @Post('locums/dispatch')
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
  async getPendingVerifications(@Query('include_all') includeAll?: string) {
    return this.adminService.getPendingDoctors(includeAll === 'true');
  }

  @Get('doctors/pending')
  async getPendingDoctors(@Query('include_all') includeAll?: string) {
    return this.adminService.getPendingDoctors(includeAll === 'true');
  }

  @Patch('verifications/partners/:partnerId')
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
  async getPendingPartners() {
    return this.adminService.getPendingPartners();
  }

  @Patch('verifications/:doctorId')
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
  async listAdminStaff() {
    return this.adminService.listAdminStaff();
  }

  @Post('staff/invite')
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
  async updateAdminStaff(
    @CurrentUser() adminUser: any,
    @Param('userId') userId: string,
    @Body() body: { rbac_role?: string; permissions?: string[]; is_active?: boolean },
  ) {
    return this.adminService.updateAdminStaff(adminUser, userId, body);
  }

  @Post('doctors/:id/approve')
  @HttpCode(HttpStatus.OK)
  async approveDoctor(
    @Param('id') doctorId: string,
    @CurrentUser('id') adminUserId: string,
  ) {
    return this.adminService.approveDoctor(doctorId, adminUserId);
  }

  @Get('compliance/emergency-redirects')
  async getComplianceEmergencyRedirects() {
    return this.adminService.getTriageLogs();
  }

  @Get('triage-logs')
  async getTriageLogs() {
    return this.adminService.getTriageLogs();
  }

  @Get('compliance/audit-trail')
  async getAuditTrail(@Query('limit') limit?: string) {
    return this.adminService.getAuditTrail(limit ? Number(limit) : 100);
  }

  @Get('analytics')
  async getAnalytics() {
    return this.adminService.getAnalytics();
  }

  @Get('bookings')
  async getBookingsForInspection(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getBookingsForInspection(q, limit ? Number(limit) : 50);
  }

  @Post('disputes/:bookingId/resolve')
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
  @HttpCode(HttpStatus.CREATED)
  async onboardUser(@CurrentUser('id') adminUserId: string, @Body() body: any) {
    return this.adminService.onboardUser(adminUserId, body);
  }

  @Get('users')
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
  async updateUserStatus(
    @Param('userId') userId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { action: any; reason?: string },
  ) {
    return this.adminService.updateUserStatus(userId, adminUserId, body);
  }

  @Get('users/:userId/details')
  async getUserDetails(@Param('userId') userId: string) {
    return this.adminService.getUserDetails(userId);
  }

  @Post('users/:userId/message')
  @HttpCode(HttpStatus.OK)
  async sendDirectUserMessage(
    @Param('userId') userId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { subject?: string; message: string },
  ) {
    return this.adminService.sendDirectUserMessage(userId, adminUserId, body);
  }

  @Get('activity-feed')
  async getActivityFeed(
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getActivityFeed(category, limit ? Number(limit) : 50);
  }

  @Get('activity-stream')
  async getActivityStream(
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getActivityFeed(category, limit ? Number(limit) : 50);
  }

  @Post('verifications/:profileId/feedback')
  @HttpCode(HttpStatus.OK)
  async sendVerificationFeedback(
    @Param('profileId') profileId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { entity_type: 'DOCTOR' | 'PARTNER'; subject?: string; message: string },
  ) {
    return this.adminService.sendVerificationFeedback(profileId, adminUserId, body);
  }

  @Get('locations')
  async listLocations() {
    return this.adminService.listServiceLocations();
  }

  @Post('locations')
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
  async updateGeneralEmergencyLines(
    @CurrentUser('id') adminUserId: string,
    @Body() body: { emergency_number: string; ambulance_number: string },
  ) {
    return this.adminService.updateGeneralEmergencyLines(adminUserId, body);
  }

  @Patch('locations/:locationId')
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
  async listSupportTickets(
    @Query('status') status?: string,
    @Query('q') q?: string,
  ) {
    return this.adminService.listSupportTickets(status, q);
  }

  @Post('support/tickets/:ticketId/reply')
  @HttpCode(HttpStatus.OK)
  async replySupportTicket(
    @Param('ticketId') ticketId: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { message: string; status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' },
  ) {
    return this.adminService.replySupportTicket(ticketId, adminUserId, body);
  }

  @Get('communications')
  async listCommunications(
    @Query('audience') audience?: string,
    @Query('type') type?: string,
  ) {
    return this.adminService.listCommunications(audience, type);
  }

  @Post('communications')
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
  async updateCommunication(
    @Param('id') id: string,
    @CurrentUser('id') adminUserId: string,
    @Body() body: { is_active?: boolean; title?: string; message?: string },
  ) {
    return this.adminService.updateCommunication(id, adminUserId, body);
  }

  @Delete('communications/:id')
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
