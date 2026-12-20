import { View } from 'react-native';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import { ChoiceList } from './choice-list';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function ActivityStep({ draft, update }: StepProps) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.activity.title} />
      <ChoiceList
        options={copy.activity.options}
        value={draft.activity}
        onChange={(activity) => {
          update({ activity });
        }}
      />
    </View>
  );
}
