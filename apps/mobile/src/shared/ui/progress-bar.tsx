import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors, motion, radius } from '@/shared/theme';

export interface ProgressBarProps {
  /** 0 to 1. */
  value: number;
  label: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const progress = useSharedValue(value);
  useEffect(() => {
    progress.set(
      withTiming(value, { duration: motion.sheetMs, easing: Easing.bezier(...motion.easeOut) }),
    );
  }, [value, progress]);
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{
        height: 4,
        borderRadius: radius.pill,
        backgroundColor: colors.fill,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={[
          { height: 4, width: '100%', backgroundColor: colors.primary, transformOrigin: 'left' },
          fill,
        ]}
      />
    </View>
  );
}
