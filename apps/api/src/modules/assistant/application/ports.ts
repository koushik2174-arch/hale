/** What the advisor may know: today's numbers and foods. Never a name or phone number. */
export interface AskContext {
  hour: number;
  diet: string;
  targets: { kcal: number; proteinG: number };
  eaten: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  meals: { slot: string; foods: string[]; kcal: number }[];
}

export interface Advisor {
  /** Throws AiUnavailableError when it can't answer. */
  answer(question: string, context: AskContext): Promise<string>;
}
export const ADVISOR = Symbol('ADVISOR');

export interface AskContextSource {
  contextFor(userId: string): Promise<AskContext>;
}
export const ASK_CONTEXT_SOURCE = Symbol('ASK_CONTEXT_SOURCE');
