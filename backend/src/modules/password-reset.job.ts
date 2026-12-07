/** Cron (every minute): sends queued new passwords from forgot password and retries failed deliveries. */
import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { log } from "../common/logger";
import { isPrimary } from "../core/instance";
import { processPasswordQueue, requeueStuck } from "../domain/password-reset";

@Injectable()
export class PasswordResetJob {
  private running = false;

  @Cron(CronExpression.EVERY_MINUTE, { name: "password-queue" })
  async run() {
    if (this.running || !isPrimary()) return; // prevents overlapping runs when email delivery is slow
    this.running = true;
    try {
      await requeueStuck();
      const sent = await processPasswordQueue();
      if (sent) log("info", "mail", "New passwords sent", { count: sent });
    } catch (e) {
      log("error", "mail", `Password queue failed: ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
