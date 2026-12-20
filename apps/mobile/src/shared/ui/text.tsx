import { Text as NativeText } from 'react-native';
import type { TextProps as NativeTextProps } from 'react-native';
import { colors, type } from '@/shared/theme';
import type { TextColor, TypeVariant } from '@/shared/theme';

export interface TextProps extends NativeTextProps {
  variant?: TypeVariant;
  color?: TextColor;
  /** Tabular figures so changing numbers don't jitter. */
  numeric?: boolean;
}

/** The only way text reaches the screen: every string uses the ramp and a colour token. */
export function Text({ variant = 'body', color = 'text', numeric, style, ...rest }: TextProps) {
  return (
    <NativeText
      {...rest}
      maxFontSizeMultiplier={1.6}
      style={[
        type[variant],
        { color: colors[color] },
        numeric ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}
