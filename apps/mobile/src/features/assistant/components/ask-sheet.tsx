import { useState } from 'react';
import { Linking, View } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import { AdaptiveSheet, Button, Orb, PressableScale, Text, TextField } from '@/shared/ui';
import { askFailure, useAsk } from '../api/use-ask';
import { copy } from '../copy';

/** One question, one answer grounded in today's numbers. Not a chat log to scroll through. */
export function AskSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [question, setQuestion] = useState('');
  const [emptyTried, setEmptyTried] = useState(false);
  const ask = useAsk();

  const send = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setEmptyTried(true);
      return;
    }
    setQuestion(trimmed);
    ask.mutate(trimmed);
  };

  const reset = () => {
    ask.reset();
    setQuestion('');
    setEmptyTried(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  return (
    <AdaptiveSheet open={open} onClose={close} title={copy.title}>
      {ask.isIdle ? (
        <View style={{ gap: spacing.lg }}>
          <TextField
            label={copy.label}
            placeholder={copy.placeholder}
            hint={copy.hint}
            value={question}
            autoFocus
            maxLength={300}
            error={emptyTried && question.trim().length < 2 ? copy.empty : null}
            onChangeText={setQuestion}
            onSubmitEditing={() => {
              send(question);
            }}
            submitBehavior="submit"
            returnKeyType="send"
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {copy.suggestions.map((suggestion) => (
              <PressableScale
                key={suggestion}
                accessibilityRole="button"
                onPress={() => {
                  send(suggestion);
                }}
                style={{
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  borderRadius: radius.pill,
                  backgroundColor: colors.fill,
                }}
              >
                <Text variant="callout">{suggestion}</Text>
              </PressableScale>
            ))}
          </View>
          <Button
            title={copy.ask}
            onPress={() => {
              send(question);
            }}
          />
        </View>
      ) : (
        <View style={{ gap: spacing.lg }}>
          <Text variant="callout" color="textMuted">
            {question}
          </Text>
          {ask.isPending ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
              <Orb size={32} state="thinking" label={copy.thinking} />
              <Text variant="body" accessibilityLiveRegion="polite">
                {copy.thinking}
              </Text>
            </View>
          ) : null}
          {ask.data ? (
            <View style={{ gap: spacing.xs }} accessibilityLiveRegion="polite">
              <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                <Orb size={32} state="idle" label="" decorative />
                <Text variant="body" style={{ flex: 1 }} selectable>
                  {ask.data.answer}
                </Text>
              </View>
            </View>
          ) : null}
          {ask.data && ask.data.source !== 'hale' ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
              {(ask.data.source === 'distress' ? ['14416', '112'] : ['112']).map((number) => (
                <Button
                  key={number}
                  title={copy.call(number)}
                  onPress={() => void Linking.openURL(`tel:${number}`)}
                />
              ))}
            </View>
          ) : null}
          {ask.isError ? (
            <Text variant="body" accessibilityLiveRegion="polite">
              {copy.failures[askFailure(ask.error)]}
            </Text>
          ) : null}
          {!ask.isPending ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
              {ask.isError && askFailure(ask.error) !== 'ai_off' ? (
                <Button
                  title={copy.retry}
                  onPress={() => {
                    send(question);
                  }}
                />
              ) : null}
              <Button title={copy.askAgain} variant="secondary" onPress={reset} />
            </View>
          ) : null}
        </View>
      )}
    </AdaptiveSheet>
  );
}
