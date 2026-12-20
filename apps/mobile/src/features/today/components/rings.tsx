import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { formatNumber } from '@/shared/lib/format';
import { colors, motion, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { copy } from '../copy';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const FILL = { duration: motion.ringFillMs, easing: Easing.bezier(...motion.ringFillEasing) };

interface RingProps {
  /** Centre of the shared canvas, so rings of different sizes stay concentric. */
  center: number;
  radius: number;
  stroke: number;
  /** 0–1 of the target, already capped. */
  progress: number;
  color: string;
}

function Ring({ center, radius, stroke, progress, color }: RingProps) {
  const reduceMotion = useReducedMotion();
  const circumference = 2 * Math.PI * radius;
  const shown = useSharedValue(reduceMotion ? progress : 0);

  useEffect(() => {
    shown.set(reduceMotion ? progress : withTiming(progress, FILL));
  }, [progress, reduceMotion, shown]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - shown.get()),
  }));

  return (
    <>
      <Circle
        cx={center}
        cy={center}
        r={radius}
        stroke={colors.fill}
        strokeWidth={stroke}
        fill="none"
      />
      <AnimatedCircle
        cx={center}
        cy={center}
        r={radius}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${String(circumference)} ${String(circumference)}`}
        animatedProps={animatedProps}
      />
    </>
  );
}

export interface RingsProps {
  kcal: number;
  kcalTarget: number;
  proteinG: number;
  proteinTarget: number;
}

const OUTER = 76;
const INNER = 58;
const STROKE = 12;

/**
 * Calories outside, protein inside. Past the target the calorie ring stays full in a deeper
 * shade with "+N": never red, because eating more is information, not failure.
 */
export function Rings({ kcal, kcalTarget, proteinG, proteinTarget }: RingsProps) {
  const over = kcal > kcalTarget;
  const size = (OUTER + STROKE) * 2;
  const center = over
    ? copy.rings.kcalOver(formatNumber(Math.round(kcal - kcalTarget)))
    : copy.rings.kcalLeft(formatNumber(Math.round(kcalTarget - kcal)));

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={copy.rings.label(
        formatNumber(Math.round(kcal)),
        formatNumber(kcalTarget),
        formatNumber(Math.round(proteinG)),
        formatNumber(proteinTarget),
      )}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xl }}
    >
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {/* Rotated so both rings start at twelve o'clock. */}
        <Svg
          width={size}
          height={size}
          style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
        >
          <Ring
            center={size / 2}
            radius={OUTER}
            stroke={STROKE}
            progress={Math.min(1, kcal / kcalTarget)}
            color={over ? colors.text : colors.primary}
          />
          <Ring
            center={size / 2}
            radius={INNER}
            stroke={STROKE}
            progress={Math.min(1, proteinG / proteinTarget)}
            color={colors.protein}
          />
        </Svg>
        <Text variant="title" numeric>
          {center}
        </Text>
        <Text variant="caption" color="textMuted">
          {copy.rings.unit}
        </Text>
      </View>
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Legend
          color={over ? colors.text : colors.primary}
          text={copy.rings.kcalOf(formatNumber(Math.round(kcal)), formatNumber(kcalTarget))}
        />
        <Legend
          color={colors.protein}
          text={copy.rings.proteinOf(
            formatNumber(Math.round(proteinG)),
            formatNumber(proteinTarget),
          )}
        />
      </View>
    </View>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text variant="callout" numeric style={{ flex: 1 }}>
        {text}
      </Text>
    </View>
  );
}
