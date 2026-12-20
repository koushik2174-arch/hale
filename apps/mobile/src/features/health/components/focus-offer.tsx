import type { ActiveFocus, SuggestedFocus } from '@hale/contracts';
import { View } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import { Button, Text } from '@/shared/ui';
import { copy } from '../copy';

/**
 * The bridge from a report to daily food: each suggested focus can be added to (or taken off)
 * today's targets. Today then tracks it next to calories and protein.
 */
export function FocusOffer({
  suggested,
  active,
  markerName,
  busy,
  failed,
  onChange,
}: {
  suggested: readonly SuggestedFocus[];
  active: readonly ActiveFocus[];
  markerName: (marker: SuggestedFocus['marker']) => string;
  busy: boolean;
  failed: boolean;
  onChange: (next: SuggestedFocus[]) => void;
}) {
  if (suggested.length === 0) return null;
  const current = active.map((a) => ({ id: a.id, marker: a.marker }));
  return (
    <View style={{ gap: spacing.sm }}>
      {suggested.map((focus) => {
        const on = current.some((a) => a.id === focus.id);
        const title = copy.focus.title(focus.id);
        return (
          <View
            key={focus.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radius.lg,
              backgroundColor: colors.fill,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="calloutStrong">{title}</Text>
              <Text variant="caption" color="textMuted">
                {on ? copy.focus.added : copy.focus.because(markerName(focus.marker))}
              </Text>
            </View>
            <Button
              title={on ? copy.focus.remove : copy.focus.add(title)}
              variant={on ? 'quiet' : 'secondary'}
              disabled={busy}
              onPress={() => {
                onChange(on ? current.filter((a) => a.id !== focus.id) : [...current, focus]);
              }}
            />
          </View>
        );
      })}
      {failed ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.focus.failed}
        </Text>
      ) : null}
    </View>
  );
}
