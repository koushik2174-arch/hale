import { useWindowDimensions } from 'react-native';

/** docs/DESIGN.md "Adaptive surfaces": phone < 600 ≤ tablet < 1024 ≤ desktop. */
export type Breakpoint = 'phone' | 'tablet' | 'desktop';

export function breakpointFor(width: number): Breakpoint {
  if (width < 600) return 'phone';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function useBreakpoint(): Breakpoint {
  return breakpointFor(useWindowDimensions().width);
}
