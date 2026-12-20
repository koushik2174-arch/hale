import { View } from 'react-native';
import { ChoiceCard } from '@/shared/ui';
import { spacing } from '@/shared/theme';

export interface ChoiceListProps<T extends string> {
  options: Readonly<Record<T, { title: string; detail: string }>>;
  value: T | undefined;
  onChange: (value: T) => void;
}

export function ChoiceList<T extends string>({ options, value, onChange }: ChoiceListProps<T>) {
  // Object.keys widens to string[]; `options` is a literal Record<T, …>, so its keys are T.
  const keys = Object.keys(options) as T[];
  return (
    <View accessibilityRole="radiogroup" style={{ gap: spacing.sm }}>
      {keys.map((key) => (
        <ChoiceCard
          key={key}
          title={options[key].title}
          detail={options[key].detail}
          selected={value === key}
          onSelect={() => {
            onChange(key);
          }}
        />
      ))}
    </View>
  );
}
