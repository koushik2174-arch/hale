import { View } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import { Button, Text } from '@/shared/ui';
import { copy } from '../copy';

/** The one-time, in-context offer to turn on reminders. */
export function NudgeOffer({
  onAccept,
  onDecline,
}: {
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <View
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.fill,
      }}
    >
      <Text variant="body">{copy.offer.text}</Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={copy.offer.accept} variant="secondary" onPress={onAccept} />
        <Button title={copy.offer.decline} variant="quiet" onPress={onDecline} />
      </View>
    </View>
  );
}
