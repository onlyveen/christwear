CREATE TYPE "public"."product_status" AS ENUM('preorder', 'in_stock', 'sold_out', 'hidden');--> statement-breakpoint
CREATE TABLE "images" (
	"id" text PRIMARY KEY NOT NULL,
	"content_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "images_type_ck" CHECK ("images"."content_type" in ('image/jpeg', 'image/png', 'image/webp'))
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_native" text,
	"collection" text DEFAULT 'launch-drop' NOT NULL,
	"price_paise" integer NOT NULL,
	"compare_at_paise" integer,
	"status" "product_status" DEFAULT 'hidden' NOT NULL,
	"ships_by" text,
	"sizes" jsonb NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"story" text DEFAULT '' NOT NULL,
	"fabric" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_price_ck" CHECK ("products"."price_paise" >= 0 and ("products"."compare_at_paise" is null or "products"."compare_at_paise" >= 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "products_slug_uq" ON "products" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "products_code_uq" ON "products" USING btree ("code");