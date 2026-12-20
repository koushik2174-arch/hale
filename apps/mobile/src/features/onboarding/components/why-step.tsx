import { View } from 'react-native';
import { TextField } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function WhyStep({ draft, update, next }: StepProps) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={copy.why.title} hint={copy.why.hint} />
      <TextField
        label={copy.why.label}
        value={draft.why}
        onChangeText={(why) => {
          update({ why });
        }}
        placeholder={copy.why.placeholder}
        maxLength={140}
        autoFocus
        returnKeyType="next"
        onSubmitEditing={next}
      />
    </View>
  );
}
