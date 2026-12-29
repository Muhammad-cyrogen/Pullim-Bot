ALTER TABLE "budget_periods" ADD COLUMN "rollover_notified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_reminder_sent_date" date;--> statement-breakpoint
CREATE INDEX "budget_periods_status_ends_idx" ON "budget_periods" USING btree ("status","ends_at");--> statement-breakpoint
CREATE INDEX "users_reminder_lookup_idx" ON "users" USING btree ("reminder_enabled","reminder_hour","last_reminder_sent_date");--> statement-breakpoint
UPDATE "budget_periods" SET "rollover_notified_at" = COALESCE("closed_at", now()) WHERE "status" = 'closed' AND "rollover_notified_at" IS NULL;
