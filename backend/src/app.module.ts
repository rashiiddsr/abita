import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { FEATURE_MODULES } from "./modules";

// API only: the /admin & /staff pages are served by the frontend app (frontend folder), which proxies /api here.
// ScheduleModule: scheduled jobs (@Cron), e.g. the new-password queue (forgot password).
@Module({ imports: [ScheduleModule.forRoot(), ...FEATURE_MODULES] })
export class AppModule {}
