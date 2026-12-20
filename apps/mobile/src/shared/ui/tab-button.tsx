import type { TabTriggerSlotProps } from 'expo-router/ui';
import { haptics } from '@/shared/lib/haptics';
import { colors, radius, spacing } from '@/shared/theme';
import { Icon } from './icon';
import type { IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type TabButtonProps = TabTriggerSlotProps & {
  icon: IconName;
  label: string;
  /** `bar`: icon over label, bottom of a phone. `rail`: icon beside label, desktop side nav. */
  layout?: 'bar' | 'rail';
};

/** One quiet tab: the current one in primary, no badge. On the rail it sits on a soft fill. */
export function TabButton({
  icon,
  label,
  layout = 'bar',
  isFocused = false,
  onPress,
  ...rest
}: TabButtonProps) {
  const rail = layout === 'rail';
  return (
    <PressableScale
      {...rest}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      containerStyle={rail ? undefined : { flex: 1 }}
      style={
        rail
          ? {
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
              borderRadius: radius.md,
              backgroundColor: isFocused ? colors.fill : 'transparent',
            }
          : { alignItems: 'center', gap: 2, paddingVertical: spacing.xs }
      }
      onPress={(event) => {
        if (!isFocused) haptics.selection();
        onPress?.(event);
      }}
    >
      <Icon name={icon} color={isFocused ? 'primary' : 'textMuted'} />
      <Text
        variant={rail ? (isFocused ? 'bodyStrong' : 'body') : 'caption'}
        color={isFocused ? 'primary' : 'textMuted'}
      >
        {label}
      </Text>
    </PressableScale>
  );
}
