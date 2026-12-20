import type { Nutrition, PortionUnit } from './food-catalog';

export type Confidence = 'high' | 'medium' | 'low';

/** One food the AI (or a person) named, before the catalog does the arithmetic. */
export interface RecognizedFood {
  name: string;
  quantity: number;
  unit: PortionUnit | null;
  /** The model's own per-unit guess; used only when the catalog has no match. */
  estimatedPerUnit: Nutrition | null;
  confidence: Confidence;
}

export interface ClarifyingQuestion {
  text: string;
  options: { label: string; addKcal: number }[];
}

export type RecognitionProblem = 'not_food' | 'unclear' | 'nothing_heard';

export interface Recognition {
  foods: RecognizedFood[];
  question: ClarifyingQuestion | null;
  problem: RecognitionProblem | null;
  /** What was heard, for voice input. */
  transcript: string | null;
}
