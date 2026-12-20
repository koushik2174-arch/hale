import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/shared/theme';

export interface ScreenProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Readable column width on wide screens. */
  maxWidth?: number;
  /** Inside the tab bar the bar owns the bottom inset, so tab screens pass ['top']. */
  edges?: readonly ('top' | 'bottom')[];
}

/** Safe area, linen background, screen gutter, and a centred column on wide windows. */
export function Screen({
  children,
  style,
  maxWidth = 560,
  edges = ['top', 'bottom'],
}: ScreenProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
      <View
        style={[
          {
            flex: 1,
            width: '100%',
            maxWidth,
            alignSelf: 'center',
            paddingHorizontal: spacing.gutter,
          },
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
