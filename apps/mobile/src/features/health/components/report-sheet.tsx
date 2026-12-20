import { View } from 'react-native';
import { spacing } from '@/shared/theme';
import { AdaptiveSheet, Button, Orb, Text } from '@/shared/ui';
import { copy } from '../copy';
import type { ReportFlow } from '../hooks/use-report-flow';
import { ConfirmValues } from './confirm-values';

/** Reading, a failure with a way forward, or the values to check. One state at a time. */
export function ReportSheet({ flow }: { flow: ReportFlow }) {
  const { state } = flow;
  return (
    <AdaptiveSheet
      open={state.step !== 'idle'}
      onClose={flow.close}
      title={state.step === 'confirming' ? copy.confirm.title : copy.title}
    >
      {state.step === 'reading' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Orb size={40} state="thinking" label={copy.reading} />
          <Text variant="body" accessibilityLiveRegion="polite">
            {copy.reading}
          </Text>
        </View>
      ) : null}
      {state.step === 'failed' ? (
        <View style={{ gap: spacing.lg }}>
          <Text variant="body" accessibilityLiveRegion="polite">
            {copy.readFailed[state.failure]}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Button
              title={copy.empty.type}
              variant={state.failure === 'ai_off' ? 'primary' : 'secondary'}
              onPress={flow.type}
            />
            {state.failure !== 'ai_off' ? (
              <Button title={copy.empty.pdf} variant="quiet" onPress={flow.pdf} />
            ) : null}
          </View>
        </View>
      ) : null}
      {state.step === 'confirming' ? (
        <ConfirmValues flow={flow} draft={state.draft} problem={state.problem} />
      ) : null}
    </AdaptiveSheet>
  );
}
