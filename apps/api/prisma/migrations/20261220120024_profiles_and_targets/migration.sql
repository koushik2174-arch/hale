-- CreateEnum
CREATE TYPE "GoalType" AS ENUM ('lose_weight', 'build_strength', 'eat_better', 'improve_marker');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('female', 'male');

-- CreateEnum
CREATE TYPE "ActivityLevel" AS ENUM ('sedentary', 'light', 'moderate', 'very_active');

-- CreateEnum
CREATE TYPE "Pace" AS ENUM ('gentle', 'steady', 'brisk');

-- CreateEnum
CREATE TYPE "DietStyle" AS ENUM ('veg', 'eggetarian', 'non_veg', 'vegan');

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" UUID NOT NULL,
    "goal" "GoalType" NOT NULL,
    "why" TEXT,
    "sex" "Sex" NOT NULL,
    "birth_year" INTEGER NOT NULL,
    "height_cm" DOUBLE PRECISION NOT NULL,
    "weight_kg" DOUBLE PRECISION NOT NULL,
    "target_weight_kg" DOUBLE PRECISION,
    "pace" "Pace",
    "activity" "ActivityLevel" NOT NULL,
    "diet" "DietStyle" NOT NULL,
    "timezone" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "goal_targets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "effective_from" DATE NOT NULL,
    "kcal" INTEGER NOT NULL,
    "protein_g" INTEGER NOT NULL,
    "carbs_g" INTEGER NOT NULL,
    "fat_g" INTEGER NOT NULL,
    "fiber_g" INTEGER NOT NULL,
    "explanation" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_targets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "goal_targets_user_id_effective_from_key" ON "goal_targets"("user_id", "effective_from");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_targets" ADD CONSTRAINT "goal_targets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
