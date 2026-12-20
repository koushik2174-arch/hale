import { useState } from 'react';
import { TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';
import { colors, radius, spacing, type } from '@/shared/theme';
import { Text } from './text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** Shown before the input, e.g. "+91". */
  prefix?: string;
  /** A field-level message; replaces the hint and is announced to screen readers. */
  error?: string | null;
  hint?: string;
  /** For a field inside a labelled row: the label is read aloud but not drawn. */
  hideLabel?: boolean;
  ref?: React.Ref<TextInputInstance>;
}

/** Label above, fill background, no box border until focus. */
export function TextField({
  label,
  prefix,
  error,
  hint,
  hideLabel = false,
  onFocus,
  onBlur,
  ref,
  ...input
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const message = error ?? hint;
  return (
    <View style={{ gap: spacing.xs }}>
      {hideLabel ? null : (
        <Text variant="callout" color="textMuted">
          {label}
        </Text>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: hideLabel ? 44 : 56,
          borderRadius: radius.md,
          backgroundColor: colors.fill,
          paddingHorizontal: spacing.md,
          gap: spacing.xs,
          borderWidth: 1.5,
          borderColor: error ? colors.attention : focused ? colors.primary : 'transparent',
        }}
      >
        {prefix ? (
          <Text variant="bodyStrong" color="textMuted" numeric>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={ref}
          {...input}
          accessibilityLabel={label}
          accessibilityHint={message}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            type.bodyStrong,
            {
              flex: 1,
              color: colors.text,
              paddingVertical: spacing.sm,
              // The field's own border shows focus; hide the browser's ring inside it.
              outlineColor: 'transparent',
              outlineWidth: 0,
            },
          ]}
        />
      </View>
      {message ? (
        <Text
          variant="caption"
          color={error ? 'attention' : 'textMuted'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}
