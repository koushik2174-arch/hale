import { useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/shared/theme';

export type KeyboardFormProps = {
  /** The fields. Scrolls, and keeps the focused field above the footer when the keyboard opens. */
  children: ReactNode;
  /** The primary action. Rides on top of the keyboard. */
  footer: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

/**
 * A form with a footer button that sits on the keyboard. The footer's height is measured, so the
 * focused field is scrolled clear of it, not hidden behind it, even when an error makes it taller.
 */
export function KeyboardForm({ children, footer, contentContainerStyle }: KeyboardFormProps) {
  const [footerHeight, setFooterHeight] = useState(0);
  const insets = useSafeAreaInsets();

  return (
    <>
      <KeyboardAwareScrollView
        // Distance kept between the keyboard and the focused field: the footer plus a small gap.
        bottomOffset={footerHeight + spacing.sm}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={contentContainerStyle}
        style={{ flex: 1 }}
      >
        {children}
      </KeyboardAwareScrollView>
      {/*
        The footer rests above the screen's bottom inset, and the keyboard height already includes
        that inset (edge-to-edge). Dropping by the inset when open puts the footer right on the keyboard.
      */}
      <KeyboardStickyView offset={{ opened: insets.bottom }}>
        <View
          onLayout={(event) => {
            const height = event.nativeEvent.layout.height;
            setFooterHeight((previous) => (previous === height ? previous : height));
          }}
        >
          {footer}
        </View>
      </KeyboardStickyView>
    </>
  );
}
