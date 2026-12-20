import type { Brief } from '@hale/contracts';
import { View } from 'react-native';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Orb, Text } from '@/shared/ui';
import { copy } from '../copy';

/** One line from Hale and at most one thing to do about it. */
export function BriefCard({ brief, onAction }: { brief: Brief; onAction: () => void }) {
  const action = copy.briefAction(brief);
  const done = brief.kind === 'day_complete';
  return (
    <View
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}
    >
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Orb size={32} state={done ? 'done' : 'idle'} label="" decorative />
        <Text variant="body" style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {copy.brief(brief)}
        </Text>
      </View>
      {action ? (
        <Button
          title={action}
          variant="secondary"
          onPress={onAction}
          style={{ alignSelf: 'flex-start' }}
        />
      ) : null}
    </View>
  );
}
