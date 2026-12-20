import type { TabTriggerSlotProps } from 'expo-router/ui';
import { haptics } from '@/shared/lib/haptics';
import { spacing } from '@/shared/theme';
import { Icon } from './icon';
import type { IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Text } from './text';

export type TabButtonProps = TabTriggerSlotProps & { icon: IconName; label: string };

/** One quiet tab: icon over label, the current one in primary, no pill or badge. */
export function TabButton({ icon, label, isFocused = false, onPress, ...rest }: TabButtonProps) {
  return (
    <PressableScale
      {...rest}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      containerStyle={{ flex: 1 }}
      style={{ alignItems: 'center', gap: 2, paddingVertical: spacing.xs }}
      onPress={(event) => {
        if (!isFocused) haptics.selection();
        onPress?.(event);
      }}
    >
      <Icon name={icon} color={isFocused ? 'primary' : 'textMuted'} />
      <Text variant="caption" color={isFocused ? 'primary' : 'textMuted'}>
        {label}
      </Text>
    </PressableScale>
  );
}
