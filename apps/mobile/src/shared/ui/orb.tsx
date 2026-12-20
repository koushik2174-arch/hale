import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors, motion } from '@/shared/theme';

export type OrbState = 'idle' | 'thinking' | 'done';

export interface OrbProps {
  /** What screen readers announce, from the caller's copy (e.g. "Hale", "Hale is thinking"). */
  label: string;
  size?: number;
  /** Hide from screen readers when text beside the orb already says what's happening. */
  decorative?: boolean;
  state?: OrbState;
}

const SINE = Easing.inOut(Easing.sin);

/**
 * The seed orb: the assistant's only visual signature (docs/DESIGN.md "Assistant presence").
 * A sage seed with a marigold light inside. Idle breathes over 4 s; thinking swirls the light
 * every 1.2 s; done settles. The only gradient the app is allowed.
 */
export function Orb({ label, size = 40, state = 'idle', decorative = false }: OrbProps) {
  const reduceMotion = useReducedMotion();
  const breath = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(breath);
    cancelAnimation(spin);
    if (reduceMotion || state === 'done') {
      breath.set(withTiming(1, { duration: motion.fadeMs }));
      spin.set(withTiming(0, { duration: motion.fadeMs }));
      return;
    }
    const half = motion.orb.breatheMs / 2;
    breath.set(
      withRepeat(
        withSequence(
          withTiming(state === 'thinking' ? 1.06 : 1.04, { duration: half, easing: SINE }),
          withTiming(1, { duration: half, easing: SINE }),
        ),
        -1,
      ),
    );
    if (state === 'thinking') {
      spin.set(0);
      spin.set(
        withRepeat(withTiming(360, { duration: motion.orb.thinkMs, easing: Easing.linear }), -1),
      );
    } else {
      spin.set(withTiming(0, { duration: motion.fadeMs }));
    }
  }, [state, reduceMotion, breath, spin]);

  const body = useAnimatedStyle(() => ({ transform: [{ scale: breath.get() }] }));
  const light = useAnimatedStyle(() => ({ transform: [{ rotate: `${String(spin.get())}deg` }] }));

  // SVG ids are document-global on web; two orbs must not share a gradient.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = size / 2;
  return (
    <View
      style={{ width: size, height: size }}
      accessible={!decorative}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : label}
    >
      <Animated.View style={[{ width: size, height: size }, body]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id={`seed${id}`} cx="45%" cy="40%" r="60%">
              <Stop offset="0" stopColor={colors.primary} stopOpacity="0.55" />
              <Stop offset="1" stopColor={colors.primary} stopOpacity="1" />
            </RadialGradient>
          </Defs>
          <Circle cx={r} cy={r} r={r} fill={`url(#seed${id})`} />
        </Svg>
        <Animated.View style={[{ position: 'absolute', width: size, height: size }, light]}>
          <Svg width={size} height={size}>
            <Defs>
              <RadialGradient id={`light${id}`} cx="32%" cy="30%" r="38%">
                <Stop offset="0" stopColor={colors.accent} stopOpacity="0.95" />
                <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={r} cy={r} r={r} fill={`url(#light${id})`} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
