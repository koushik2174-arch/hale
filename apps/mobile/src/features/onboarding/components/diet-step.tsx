import { View } from 'react-native';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import { ChoiceList } from './choice-list';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function DietStep({ draft, update }: StepProps) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.diet.title} />
      <ChoiceList
        options={copy.diet.options}
        value={draft.diet}
        onChange={(diet) => {
          update({ diet });
        }}
      />
    </View>
  );
}
