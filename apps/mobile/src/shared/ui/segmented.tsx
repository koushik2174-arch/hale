import { View } from 'react-native';
import { haptics } from '../lib/haptics';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export interface SegmentedProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** A compact either/or: units, yes/no, sex. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.fill,
        borderRadius: radius.pill,
        padding: spacing.xxs,
        alignSelf: 'flex-start',
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => {
              haptics.selection();
              onChange(option.value);
            }}
            style={{
              minHeight: 44,
              minWidth: 64,
              paddingHorizontal: spacing.md,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.surface : 'transparent',
              boxShadow: selected ? shadows.lift : undefined,
            }}
          >
            <Text
              variant={selected ? 'calloutStrong' : 'callout'}
              color={selected ? 'text' : 'textMuted'}
            >
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
