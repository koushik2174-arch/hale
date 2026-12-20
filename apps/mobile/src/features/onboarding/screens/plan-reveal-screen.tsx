import type { MyPlan } from '@hale/contracts';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { ApiError } from '@/shared/lib/api-error';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useMyPlan } from '@/features/plan';
import { useSessionStore } from '@/features/session';
import { formatNumber, formatShortDate } from '@/shared/lib/format';
import { haptics } from '@/shared/lib/haptics';
import { Button, Orb, Screen, Text } from '@/shared/ui';
import { colors, motion, radius, spacing } from '@/shared/theme';
import { copy } from '../copy';
import { firstHabits } from '../model/first-habits';
import { useOnboardingStore } from '../model/onboarding-store';

/** Counts up to `target` over the ring-fill duration, ease-out. Reduced motion shows it at once. */
function useCountUp(target: number): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / motion.ringFillMs);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [target, reduceMotion]);
  return reduceMotion ? target : value;
}

function whyLines({ profile, targets }: MyPlan): string[] {
  const e = targets.explanation;
  const lines = [
    copy.reveal.burn(
      formatNumber(e.maintenanceKcal),
      formatNumber(e.bmrKcal),
      String(e.activityFactor),
    ),
  ];
  if (e.flooredForSafety) {
    lines.push(copy.reveal.floored(formatNumber(targets.kcal)));
  } else if (profile.goal === 'lose_weight' && e.adjustmentKcal < 0) {
    const less = formatNumber(Math.abs(e.adjustmentKcal));
    // One decimal reads as a pace; two reads as false precision.
    const perWeek = (Math.round(Math.abs(e.weeklyChangeKg) * 10) / 10).toFixed(1);
    lines.push(
      e.expectedTargetDate && profile.targetWeightKg !== undefined
        ? copy.reveal.loseBy(
            less,
            perWeek,
            String(profile.targetWeightKg),
            formatShortDate(e.expectedTargetDate),
          )
        : copy.reveal.lose(less, perWeek),
    );
  } else if (profile.goal === 'build_strength') {
    lines.push(copy.reveal.gain(formatNumber(e.adjustmentKcal)));
  } else {
    lines.push(copy.reveal.maintain);
  }
  return lines;
}

function Reveal({ plan }: { plan: MyPlan }) {
  const user = useSessionStore((s) => (s.session.status === 'signedIn' ? s.session.user : null));
  const updateUser = useSessionStore((s) => s.updateUser);
  const resetOnboarding = useOnboardingStore((s) => s.reset);
  const setPhase = useOnboardingStore((s) => s.setPhase);
  const kcal = useCountUp(plan.targets.kcal);
  const protein = useCountUp(plan.targets.proteinG);
  const habits = firstHabits(plan);

  useEffect(() => {
    haptics.success();
  }, []);

  const start = () => {
    if (!user) return;
    // Clears the 'revealing' phase too, which moves the route guard to the app.
    resetOnboarding();
    // Flipping `onboarded` moves the route guard to the app.
    void updateUser({ ...user, name: plan.profile.name, onboarded: true });
  };

  const enter = (i: number) => FadeInDown.delay(motion.ringFillMs + i * 80).duration(320);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          paddingTop: spacing.xxl,
          paddingBottom: spacing.xxl,
          gap: spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Orb size={28} state="done" label={copy.orb} />
            <Text variant="bodyStrong" color="primary">
              {copy.reveal.eyebrow(plan.profile.name)}
            </Text>
          </View>
          <View
            accessible
            accessibilityLabel={`${formatNumber(plan.targets.kcal)} ${copy.reveal.kcalUnit}`}
          >
            <Text variant="hero" numeric>
              {formatNumber(kcal)}
            </Text>
            <Text variant="body" color="textMuted">
              {copy.reveal.kcalUnit}
            </Text>
          </View>
          <View
            accessible
            accessibilityLabel={copy.reveal.protein(formatNumber(plan.targets.proteinG))}
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: spacing.sm,
              flexWrap: 'wrap',
            }}
          >
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: radius.pill,
                backgroundColor: colors.protein,
              }}
            />
            <Text variant="heading" numeric>
              {copy.reveal.protein(formatNumber(protein))}
            </Text>
          </View>
          <Text variant="callout" color="textMuted" numeric>
            {copy.reveal.macros(
              formatNumber(plan.targets.carbsG),
              formatNumber(plan.targets.fatG),
              formatNumber(plan.targets.fiberG),
            )}
          </Text>
        </View>

        <Animated.View entering={enter(0)} style={{ gap: spacing.sm }}>
          <Text variant="heading" accessibilityRole="header">
            {copy.reveal.whyTitle}
          </Text>
          {whyLines(plan).map((line) => (
            <Text key={line} variant="body" numeric>
              {line}
            </Text>
          ))}
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ gap: spacing.md }}>
          <Text variant="heading" accessibilityRole="header">
            {copy.reveal.habitsTitle}
          </Text>
          {habits.map((habit, i) => (
            <View key={habit.title} style={{ flexDirection: 'row', gap: spacing.md }}>
              <Text variant="title" color="primary" numeric style={{ width: 24 }}>
                {String(i + 1)}
              </Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{habit.title}</Text>
                <Text variant="callout" color="textMuted">
                  {habit.reason}
                </Text>
              </View>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
      <Animated.View entering={enter(2)} style={{ gap: spacing.xs, paddingBottom: spacing.md }}>
        <Button title={copy.reveal.start} onPress={start} />
        <Button
          title={copy.reveal.edit}
          variant="quiet"
          onPress={() => {
            setPhase('answering');
            router.replace('/onboarding');
          }}
        />
      </Animated.View>
    </Screen>
  );
}

/** The payoff of onboarding: the numbers, why they are what they are, and three first habits. */
export function PlanRevealScreen() {
  const plan = useMyPlan();
  const setPhase = useOnboardingStore((s) => s.setPhase);
  if (plan.data) return <Reveal plan={plan.data} />;
  if (plan.isError) {
    const offline = plan.error instanceof ApiError && plan.error.kind === 'offline';
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Orb size={28} label={copy.orb} />
            <Text variant="body" style={{ flex: 1 }}>
              {offline ? copy.reveal.loadOffline : copy.reveal.loadFailed}
            </Text>
          </View>
          <Button
            title={copy.reveal.retry}
            loading={plan.isFetching}
            onPress={() => {
              void plan.refetch();
            }}
          />
          <Button
            title={copy.reveal.edit}
            variant="quiet"
            onPress={() => {
              setPhase('answering');
              router.replace('/onboarding');
            }}
          />
        </View>
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    </Screen>
  );
}
