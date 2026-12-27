CREATE TYPE "public"."document_state" AS ENUM('REGISTERED', 'CHUNKED', 'EMBEDDED', 'EXTRACTED', 'RESOLVED', 'PUBLISHED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."extraction_state" AS ENUM('PENDING', 'DONE', 'FAILED');--> statement-breakpoint
CREATE TABLE "chunks" (
	"global_uuid" uuid PRIMARY KEY NOT NULL,
	"doc_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"chunk_sequence" integer NOT NULL,
	"section_path" text DEFAULT '' NOT NULL,
	"section_title" text DEFAULT '' NOT NULL,
	"text" text NOT NULL,
	"owned_span_start" integer NOT NULL,
	"owned_span_end" integer NOT NULL,
	"page_start" integer,
	"page_end" integer,
	"token_count" integer,
	"extraction_state" "extraction_state" DEFAULT 'PENDING' NOT NULL,
	"entity_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chunks_doc_sequence_uq" UNIQUE("doc_id","chunk_sequence"),
	CONSTRAINT "chunks_owned_span_ck" CHECK ("chunks"."owned_span_start" >= 0 AND "chunks"."owned_span_end" >= "chunks"."owned_span_start")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"doc_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"filename" text NOT NULL,
	"content_hash" text NOT NULL,
	"doc_version" integer DEFAULT 1 NOT NULL,
	"state" "document_state" DEFAULT 'REGISTERED' NOT NULL,
	"chunk_total" integer,
	"failure_stage" text,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_project_hash_uq" UNIQUE("project_id","content_hash"),
	CONSTRAINT "documents_doc_project_uq" UNIQUE("doc_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chunks" ADD CONSTRAINT "chunks_document_fk" FOREIGN KEY ("doc_id","project_id") REFERENCES "public"."documents"("doc_id","project_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chunks_project_id_idx" ON "chunks" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "projects_user_id_idx" ON "projects" USING btree ("user_id","created_at");