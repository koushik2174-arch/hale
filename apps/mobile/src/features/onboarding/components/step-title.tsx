import { View } from 'react-native';
import { Text } from '@/shared/ui';
import { spacing } from '@/shared/theme';

export function StepTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {hint ? (
        <Text variant="callout" color="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
