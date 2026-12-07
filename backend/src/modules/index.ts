import { Module } from "@nestjs/common";
import { CheckoutReminderJob } from "./checkout-reminder.job";
import { PasswordResetJob } from "./password-reset.job";
import { AdminController } from "./admin.controller";
import { AuthController } from "./auth.controller";
import { ConsoleController } from "./console.controller";
import { HealthController } from "./health.controller";
import { DocumentNoticeJob } from "./document-notice.job";
import { FilesController } from "./files.controller";
import { HrController } from "./hr.controller";
import { MeController } from "./me.controller";
import { PresenceController } from "./presence.controller";
import { RealtimeController } from "./realtime.controller";
import { ReportsController } from "./reports.controller";
import { ScheduleController } from "./schedule.controller";
import { StaffIoController } from "./staff-io.controller";

/** Status (health) & real-time stream (SSE). */
@Module({ controllers: [HealthController, RealtimeController] })
export class SystemModule {}

/** Sign in, sign out, forgot password (+ new-password queue cron), public config, session profile (/me). */
@Module({ controllers: [AuthController], providers: [PasswordResetJob] })
export class AuthModule {}

/** Staff account: profile, schedule, notifications, leave/sick leave & shift swap requests. */
@Module({ controllers: [MeController] })
export class MeModule {}

/** Face enrollment & verification, check in/out (+ check-out reminder cron). */
@Module({ controllers: [PresenceController], providers: [CheckoutReminderJob] })
export class PresenceModule {}

/**
 * HR Admin & Unit Head dashboard.
 * Order matters: /admin/staff/export & /staff/template (StaffIo) must be registered before /admin/staff/:id (Console).
 */
@Module({ controllers: [StaffIoController, AdminController, HrController, ConsoleController] })
export class AdminModule {}

/** Monthly schedule, shift patterns, holidays. */
@Module({ controllers: [ScheduleController] })
export class ScheduleModule {}

/** Reports & Excel/PDF export. */
@Module({ controllers: [ReportsController] })
export class ReportsModule {}

/** Documents: company files & staff files (+ notice & reminder cron). */
@Module({ controllers: [FilesController], providers: [DocumentNoticeJob] })
export class FilesModule {}

export const FEATURE_MODULES = [SystemModule, AuthModule, MeModule, PresenceModule, AdminModule, ScheduleModule, ReportsModule, FilesModule];
