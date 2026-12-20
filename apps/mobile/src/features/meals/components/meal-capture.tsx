import { useMealCapture } from '../hooks/use-meal-capture';
import { CaptureDock } from './capture-dock';
import { CaptureSheet } from './capture-sheet';

/** The log-a-meal dock and its sheet: photo, voice or text in, an editable meal out. */
export function MealCapture() {
  const capture = useMealCapture();
  return (
    <>
      <CaptureDock capture={capture} />
      <CaptureSheet capture={capture} />
    </>
  );
}
