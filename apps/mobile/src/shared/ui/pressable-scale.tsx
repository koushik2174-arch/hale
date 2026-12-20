import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '@/shared/theme';

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  /** Layout in the parent (flex, alignSelf); `style` styles the surface that scales. */
  containerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const PRESS = { duration: motion.pressMs, easing: Easing.bezier(...motion.easeOut) };

/** Press feedback for every tappable surface: 120 ms, 3 % scale, on the UI thread. */
export function PressableScale({
  style,
  containerStyle,
  children,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      {...rest}
      style={containerStyle}
      disabled={disabled}
      hitSlop={8}
      pressRetentionOffset={16}
      onPressIn={(e) => {
        if (!reduceMotion) scale.set(withTiming(motion.pressScale, PRESS));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, PRESS));
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}
