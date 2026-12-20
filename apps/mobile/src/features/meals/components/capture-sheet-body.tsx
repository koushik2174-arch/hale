import { useState } from 'react';
import { View } from 'react-native';
import { spacing } from '@/shared/theme';
import { Button, Orb, Text, TextField } from '@/shared/ui';
import { DEFAULT_PHOTO_SOURCE } from '../api/media';
import { copy } from '../copy';
import type { MealCaptureApi } from '../hooks/use-meal-capture';
import { DraftEditor } from './draft-editor';

function OrbLine({ text, thinking }: { text: string; thinking?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Orb size={32} state={thinking ? 'thinking' : 'idle'} label={copy.sheet.title} decorative />
      <Text variant="body" style={{ flex: 1 }} accessibilityLiveRegion="polite">
        {text}
      </Text>
    </View>
  );
}

function Typing({ capture, text }: { capture: MealCaptureApi; text: string }) {
  const [emptyTried, setEmptyTried] = useState(false);
  const read = () => {
    if (!text.trim()) {
      setEmptyTried(true);
      return;
    }
    capture.read(text);
  };
  return (
    <View style={{ gap: spacing.lg }}>
      <TextField
        label={copy.typing.label}
        placeholder={copy.typing.placeholder}
        hint={copy.typing.hint}
        value={text}
        autoFocus
        multiline
        maxLength={500}
        error={emptyTried && !text.trim() ? copy.typing.empty : null}
        onChangeText={capture.setText}
        onSubmitEditing={read}
        submitBehavior="submit"
        returnKeyType="done"
      />
      <Button title={copy.typing.read} onPress={read} />
    </View>
  );
}

/** One state of the log-a-meal sheet at a time, each with its own way forward. */
export function CaptureSheetBody({ capture }: { capture: MealCaptureApi }) {
  const { state } = capture;
  switch (state.step) {
    case 'closed':
      return null;
    case 'typing':
      return <Typing capture={capture} text={state.text} />;
    case 'listening':
      return (
        <View style={{ gap: spacing.xl, alignItems: 'center', paddingVertical: spacing.lg }}>
          <Orb size={88} state="thinking" label={copy.listening.title} decorative />
          <View style={{ gap: spacing.xs, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Text variant="heading">{copy.listening.title}</Text>
            <Text variant="callout" color="textMuted" style={{ textAlign: 'center' }}>
              {copy.listening.hint}
            </Text>
            <Text variant="caption" color="textMuted">
              {copy.listening.limit}
            </Text>
          </View>
          <View style={{ alignSelf: 'stretch', gap: spacing.xs }}>
            <Button title={copy.listening.stop} onPress={capture.stopListening} />
            <Button title={copy.listening.cancel} variant="quiet" onPress={capture.close} />
          </View>
        </View>
      );
    case 'analyzing':
      return (
        <View style={{ paddingVertical: spacing.xl }}>
          <OrbLine text={copy.analyzing[state.source]} thinking />
        </View>
      );
    case 'problem':
      return (
        <View style={{ gap: spacing.lg }}>
          {state.transcript ? (
            <Text variant="callout" color="textMuted">
              {copy.editing.heard(state.transcript)}
            </Text>
          ) : null}
          <OrbLine text={copy.problems[state.problem]} />
          {state.source === 'photo' ? (
            <View style={{ gap: spacing.xs }}>
              <Button
                title={copy.actions.retake}
                onPress={() => {
                  capture.snap(DEFAULT_PHOTO_SOURCE);
                }}
              />
              <Button
                title={copy.actions.gallery}
                variant="secondary"
                onPress={() => {
                  capture.snap('library');
                }}
              />
            </View>
          ) : capture.canRetry ? (
            <Button title={copy.actions.retry} onPress={capture.retry} />
          ) : null}
          <Button title={copy.actions.typeInstead} variant="quiet" onPress={capture.typeInstead} />
        </View>
      );
    case 'failed': {
      return (
        <View style={{ gap: spacing.lg }}>
          <OrbLine text={copy.failures[state.failure]} />
          {capture.canRetry ? (
            <Button
              title={state.failure === 'too_short' ? copy.dock.voice : copy.actions.retry}
              onPress={capture.retry}
            />
          ) : null}
          <Button
            title={copy.actions.typeInstead}
            variant={state.failure === 'ai_off' ? 'primary' : 'quiet'}
            onPress={capture.typeInstead}
          />
        </View>
      );
    }
    case 'editing':
      return <DraftEditor capture={capture} editing={state} />;
  }
}
