import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { ApiError } from '@/shared/lib/api-error';
import { haptics } from '@/shared/lib/haptics';
import { Button, Screen, Text, TextField } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { useIdentify } from '../api/use-identify';
import { copy } from '../copy';
import { readPhoneInput } from '../model/phone-input';

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return copy.errors.generic;
  if (error.kind === 'offline') return copy.errors.offline;
  if (error.kind === 'timeout') return copy.errors.slow;
  if (error.code === 'RATE_LIMITED') return copy.errors.rateLimited;
  if (error.code === 'VALIDATION_FAILED') return copy.errors.invalid;
  return copy.errors.generic;
}

/** The whole sign-in: one field, one button. Routing reacts to the session, not this screen. */
export function PhoneScreen() {
  const [phone, setPhone] = useState(readPhoneInput(''));
  const [showInvalid, setShowInvalid] = useState(false);
  const identify = useIdentify();

  const submit = () => {
    if (!phone.e164) {
      setShowInvalid(true);
      return;
    }
    haptics.tap();
    identify.mutate(phone.e164);
  };

  const error =
    showInvalid && !phone.e164
      ? copy.errors.invalid
      : identify.isError
        ? messageFor(identify.error)
        : null;

  return (
    <Screen>
      <View style={{ flex: 1, paddingTop: spacing.xxxl, gap: spacing.xxl }}>
        <Text variant="bodyStrong" color="primary">
          {copy.brand}
        </Text>
        <View style={{ gap: spacing.sm }}>
          <Text variant="title" accessibilityRole="header">
            {copy.phone.title}
          </Text>
          <Text variant="callout" color="textMuted">
            {copy.phone.body}
          </Text>
        </View>
        <TextField
          label={copy.phone.label}
          prefix="+91"
          value={phone.display}
          onChangeText={(text) => {
            setPhone(readPhoneInput(text));
            setShowInvalid(false);
            identify.reset();
          }}
          placeholder={copy.phone.placeholder}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel-national"
          inputMode="tel"
          autoFocus
          returnKeyType="go"
          onSubmitEditing={submit}
          error={error}
          hint={copy.phone.hint}
        />
        <Text variant="caption" color="textMuted">
          {copy.phone.privacy}
        </Text>
      </View>
      <KeyboardStickyView offset={{ opened: spacing.md }}>
        <View style={{ gap: spacing.sm, paddingBottom: spacing.md }}>
          <Button title={copy.phone.continue} onPress={submit} loading={identify.isPending} />
          <Text variant="caption" color="textMuted" style={{ textAlign: 'center' }}>
            {copy.phone.demoNote}
          </Text>
        </View>
      </KeyboardStickyView>
    </Screen>
  );
}
