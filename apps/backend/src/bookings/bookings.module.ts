import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { QueueService } from './queue.service';
import { AppointmentLifecycleService } from './appointment-lifecycle.service';
import { TriageModule } from '../triage/triage.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [TriageModule, PaymentsModule],
  controllers: [BookingsController],
  providers: [BookingsService, QueueService, AppointmentLifecycleService],
  exports: [BookingsService, QueueService, AppointmentLifecycleService],
})
export class BookingsModule {}
