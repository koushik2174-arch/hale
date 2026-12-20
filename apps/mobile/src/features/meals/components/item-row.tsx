import type { MealItem } from '@hale/contracts';
import { View } from 'react-native';
import { formatNumber } from '@/shared/lib/format';
import { haptics } from '@/shared/lib/haptics';
import { colors, radius, spacing } from '@/shared/theme';
import { Icon, PressableScale, Text } from '@/shared/ui';
import type { IconName } from '@/shared/ui';
import { copy } from '../copy';
import { formatQuantity } from '../model/portions';

export interface ItemRowProps {
  item: MealItem;
  onStep: (direction: 1 | -1) => void;
  onRemove: () => void;
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={{
        width: 36,
        height: 36,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.fill,
      }}
    >
      <Icon name={icon} size={18} />
    </PressableScale>
  );
}

/** One food: what it is, how much, and − / + in the unit people actually use. */
export function ItemRow({ item, onStep, onRemove }: ItemRowProps) {
  const kcal = Math.round(item.perUnit.kcal * item.quantity);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.xs,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {item.name}
        </Text>
        <Text variant="callout" color="textMuted" numeric>
          {copy.portion(formatQuantity(item.quantity), item.unit, item.quantity)} ·{' '}
          {copy.editing.exact(formatNumber(kcal))}
        </Text>
      </View>
      <RoundButton
        icon="minus"
        label={copy.editing.decrease(item.name)}
        onPress={() => {
          onStep(-1);
        }}
      />
      <RoundButton
        icon="plus"
        label={copy.editing.increase(item.name)}
        onPress={() => {
          onStep(1);
        }}
      />
      <RoundButton icon="close" label={copy.editing.remove(item.name)} onPress={onRemove} />
    </View>
  );
}
