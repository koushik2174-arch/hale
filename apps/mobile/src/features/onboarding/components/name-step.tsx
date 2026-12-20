import { View } from 'react-native';
import { Orb, Text, TextField } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { copy } from '../copy';
import type { StepProps } from './step-props';
import { StepTitle } from './step-title';

export function NameStep({ draft, update, next }: StepProps) {
  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Orb size={32} label={copy.orb} />
        <Text variant="callout" color="textMuted" style={{ flex: 1 }}>
          {copy.name.hello}
        </Text>
      </View>
      <StepTitle title={copy.name.title} />
      <TextField
        label={copy.name.label}
        value={draft.name}
        onChangeText={(name) => {
          update({ name });
        }}
        autoFocus
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        maxLength={40}
        returnKeyType="next"
        onSubmitEditing={next}
      />
    </View>
  );
}
