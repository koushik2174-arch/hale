import { View } from 'react-native';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import { ChoiceList } from './choice-list';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function GoalStep({ draft, update }: StepProps) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.goal.title} />
      <ChoiceList
        options={copy.goal.options}
        value={draft.goal}
        onChange={(goal) => {
          update({ goal });
        }}
      />
    </View>
  );
}
