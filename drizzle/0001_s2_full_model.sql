CREATE TABLE "budget_periods" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "budget_periods_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"telegram_user_id" bigint NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"initial_budget" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "budget_periods_status_check" CHECK ("budget_periods"."status" in ('active', 'closed'))
);
--> statement-breakpoint
ALTER TABLE "budget_periods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "categories" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	"keywords" text[] DEFAULT '{}'::text[] NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"is_system" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "savings_goals" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "savings_goals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"telegram_user_id" bigint NOT NULL,
	"title" text NOT NULL,
	"target_amount" numeric(14, 2) NOT NULL,
	"saved_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "savings_goals_status_check" CHECK ("savings_goals"."status" in ('active', 'completed', 'cancelled')),
	CONSTRAINT "savings_goals_target_positive_check" CHECK ("savings_goals"."target_amount" > 0),
	CONSTRAINT "savings_goals_saved_nonnegative_check" CHECK ("savings_goals"."saved_amount" >= 0)
);
--> statement-breakpoint
ALTER TABLE "savings_goals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"telegram_user_id" bigint NOT NULL,
	"username" text,
	"first_name" text,
	"role" text DEFAULT 'user' NOT NULL,
	"currency" text DEFAULT 'UZS' NOT NULL,
	"monthly_budget" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"budget_start_day" smallint DEFAULT 1 NOT NULL,
	"reminder_hour" smallint DEFAULT 21,
	"reminder_enabled" boolean DEFAULT true NOT NULL,
	"timezone" text DEFAULT 'Asia/Tashkent' NOT NULL,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_telegram_user_id_unique" UNIQUE("telegram_user_id"),
	CONSTRAINT "users_role_check" CHECK ("users"."role" in ('user', 'admin')),
	CONSTRAINT "users_currency_check" CHECK ("users"."currency" in ('UZS', 'USD')),
	CONSTRAINT "users_budget_start_day_check" CHECK ("users"."budget_start_day" between 1 and 28),
	CONSTRAINT "users_reminder_hour_check" CHECK ("users"."reminder_hour" is null or ("users"."reminder_hour" >= 0 and "users"."reminder_hour" <= 23))
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "type" text DEFAULT 'expense' NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "category_id" bigint;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "budget_period_id" bigint;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "savings_goal_id" bigint;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "budget_periods" ADD CONSTRAINT "budget_periods_telegram_user_id_users_telegram_user_id_fk" FOREIGN KEY ("telegram_user_id") REFERENCES "public"."users"("telegram_user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_telegram_user_id_users_telegram_user_id_fk" FOREIGN KEY ("telegram_user_id") REFERENCES "public"."users"("telegram_user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "budget_periods_user_status_idx" ON "budget_periods" USING btree ("telegram_user_id","status");--> statement-breakpoint
CREATE INDEX "budget_periods_user_starts_idx" ON "budget_periods" USING btree ("telegram_user_id","starts_at");--> statement-breakpoint
CREATE INDEX "savings_goals_user_status_idx" ON "savings_goals" USING btree ("telegram_user_id","status");--> statement-breakpoint
INSERT INTO "users" ("telegram_user_id", "first_name", "role")
SELECT DISTINCT "telegram_user_id",
	CASE WHEN "telegram_user_id" = 0 THEN 'Namuna' ELSE 'Foydalanuvchi' END,
	'user'
FROM "transactions"
ON CONFLICT ("telegram_user_id") DO NOTHING;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_telegram_user_id_users_telegram_user_id_fk" FOREIGN KEY ("telegram_user_id") REFERENCES "public"."users"("telegram_user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_budget_period_id_budget_periods_id_fk" FOREIGN KEY ("budget_period_id") REFERENCES "public"."budget_periods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_savings_goal_id_savings_goals_id_fk" FOREIGN KEY ("savings_goal_id") REFERENCES "public"."savings_goals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transactions_user_type_created_idx" ON "transactions" USING btree ("telegram_user_id","type","created_at");--> statement-breakpoint
CREATE INDEX "transactions_category_idx" ON "transactions" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "transactions_period_idx" ON "transactions" USING btree ("budget_period_id");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_type_check" CHECK ("transactions"."type" in ('expense', 'income', 'savings_deposit', 'savings_withdraw'));--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_positive_check" CHECK ("transactions"."amount" > 0);