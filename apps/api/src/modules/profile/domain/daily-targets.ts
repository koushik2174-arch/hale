/** The numbers a person aims for each day, plus the arithmetic that produced them. */
export interface DailyTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  explanation: {
    bmrKcal: number;
    activityFactor: number;
    maintenanceKcal: number;
    adjustmentKcal: number;
    weeklyChangeKg: number;
    expectedTargetDate: string | null;
    flooredForSafety: boolean;
  };
}
