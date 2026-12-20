import { AdaptiveSheet } from '@/shared/ui';
import { copy } from '../copy';
import type { MealCaptureApi } from '../hooks/use-meal-capture';
import { CaptureSheetBody } from './capture-sheet-body';

/** The log-a-meal sheet for a capture owned by the screen. */
export function CaptureSheet({ capture }: { capture: MealCaptureApi }) {
  return (
    <AdaptiveSheet
      open={capture.state.step !== 'closed'}
      onClose={capture.close}
      title={copy.sheet.title}
    >
      <CaptureSheetBody capture={capture} />
    </AdaptiveSheet>
  );
}
