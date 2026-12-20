import { View } from 'react-native';
import { haptics } from '../lib/haptics';
import { colors, radius, spacing } from '@/shared/theme';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface ChoiceCardProps {
  title: string;
  detail?: string;
  selected: boolean;
  onSelect: () => void;
}

/** One answer among several. Selection is shown by colour and a filled marker, not colour alone. */
export function ChoiceCard({ title, detail, selected, onSelect }: ChoiceCardProps) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      onPress={() => {
        haptics.selection();
        onSelect();
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 64,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: selected ? colors.surface : colors.fill,
        borderWidth: 1.5,
        borderColor: selected ? colors.primary : 'transparent',
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        {detail ? (
          <Text variant="callout" color="textMuted">
            {detail}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.pill,
          borderWidth: 2,
          borderColor: selected ? colors.primary : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: radius.pill,
              backgroundColor: colors.primary,
            }}
          />
        ) : null}
      </View>
    </PressableScale>
  );
}
