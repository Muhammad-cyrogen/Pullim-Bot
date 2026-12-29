CREATE TABLE "user_states" (
	"telegram_user_id" bigint PRIMARY KEY NOT NULL,
	"state" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_states" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "user_states_expires_at_idx" ON "user_states" USING btree ("expires_at");