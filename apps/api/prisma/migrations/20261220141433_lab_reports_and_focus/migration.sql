-- CreateEnum
CREATE TYPE "FocusKind" AS ENUM ('fat_cap', 'carb_cap', 'fiber_floor');

-- CreateTable
CREATE TABLE "lab_reports" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "taken_on" DATE NOT NULL,
    "results" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "focus_areas" (
    "user_id" UUID NOT NULL,
    "focus" "FocusKind" NOT NULL,
    "marker" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "focus_areas_pkey" PRIMARY KEY ("user_id","focus")
);

-- CreateIndex
CREATE INDEX "lab_reports_user_id_taken_on_idx" ON "lab_reports"("user_id", "taken_on");

-- AddForeignKey
ALTER TABLE "lab_reports" ADD CONSTRAINT "lab_reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focus_areas" ADD CONSTRAINT "focus_areas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
