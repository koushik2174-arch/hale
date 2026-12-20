import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSavePlan } from '@/features/plan';
import { useSessionStore } from '@/features/session';
import { ApiError } from '@/shared/lib/api-error';
import { deviceTimezone } from '@/shared/lib/format';
import { haptics } from '@/shared/lib/haptics';
import { Button, ProgressBar, Screen, Text } from '@/shared/ui';
import { spacing } from '@/shared/theme';
import { AboutStep } from '../components/about-step';
import { ActivityStep } from '../components/activity-step';
import { DietStep } from '../components/diet-step';
import { GoalStep } from '../components/goal-step';
import { MeasuresStep } from '../components/measures-step';
import { NameStep } from '../components/name-step';
import type { StepProps } from '../components/step-props';
import { StepTitle } from '../components/step-title';
import { TargetStep } from '../components/target-step';
import { WhyStep } from '../components/why-step';
import { copy } from '../copy';
import { firstProblemStep, stepProblem, stepsFor, toProfileInput } from '../model/draft';
import type { StepId } from '../model/draft';
import { useOnboardingHydrated, useOnboardingStore } from '../model/onboarding-store';

const STEP_VIEWS: Record<StepId, (props: StepProps) => React.ReactNode> = {
  name: NameStep,
  goal: GoalStep,
  why: WhyStep,
  about: AboutStep,
  measures: MeasuresStep,
  activity: ActivityStep,
  target: TargetStep,
  diet: DietStep,
};

function saveErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.kind === 'offline') return copy.errors.offline;
  if (error instanceof ApiError && error.kind === 'timeout') return copy.errors.slow;
  return copy.errors.generic;
}

/** One question per screen. Answers persist on the device until the plan is saved. */
export function OnboardingScreen() {
  const session = useSessionStore((s) => s.session);
  const signOut = useSessionStore((s) => s.signOut);
  const hydrated = useOnboardingHydrated();
  const { draft, stepIndex, phase, ownerId, claim, update, goTo, setPhase } = useOnboardingStore();
  const [showErrors, setShowErrors] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const save = useSavePlan();
  const userId = session.status === 'signedIn' ? session.user.id : null;
  const userName = session.status === 'signedIn' ? session.user.name : null;

  // Claim only after saved answers are read back, or a late read could restore someone else's.
  useEffect(() => {
    if (hydrated && userId) claim(userId, userName);
  }, [hydrated, userId, userName, claim]);

  const steps = stepsFor(draft);
  const index = Math.min(stepIndex, steps.length - 1);
  const step = steps[index] ?? 'name';
  const problem = stepProblem(step, draft, new Date().getFullYear());
  const isLast = index === steps.length - 1;

  const next = () => {
    if (problem) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    haptics.tap();
    if (!isLast) {
      goTo(index + 1);
      return;
    }
    const input = toProfileInput(draft, deviceTimezone());
    if (!input) {
      // A resumed draft can be missing an answer the steps no longer ask in this order.
      setIncomplete(true);
      goTo(firstProblemStep(draft, new Date().getFullYear()) ?? 0);
      return;
    }
    setIncomplete(false);
    save.mutate(input, {
      onSuccess: () => {
        setPhase('revealing');
        router.replace('/plan-reveal');
      },
    });
  };

  const fieldError = (field: string) =>
    showErrors && problem?.kind === 'invalid' && problem.field === field
      ? copy.invalid[problem.reason]
      : null;

  if (!hydrated || ownerId !== userId) return <Screen>{null}</Screen>;
  if (phase === 'revealing') return <Redirect href="/plan-reveal" />;

  if (problem?.kind === 'stop') {
    const stop = copy.stop[problem.reason];
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
          <StepTitle title={stop.title} hint={stop.body} />
          <Button
            title={copy.stop.change}
            variant="secondary"
            onPress={() => {
              update(
                problem.reason === 'pregnant' ? { pregnant: undefined } : { birthYear: undefined },
              );
            }}
          />
        </View>
      </Screen>
    );
  }

  const StepView = STEP_VIEWS[step];
  return (
    <Screen>
      <View style={{ paddingTop: spacing.md, gap: spacing.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 44,
          }}
        >
          {index > 0 ? (
            <Button
              title={copy.back}
              variant="quiet"
              onPress={() => {
                setShowErrors(false);
                goTo(index - 1);
              }}
              style={{ paddingHorizontal: 0, minHeight: 44 }}
            />
          ) : (
            <View />
          )}
          <Text variant="caption" color="textMuted" numeric>
            {copy.stepOf(index + 1, steps.length)}
          </Text>
        </View>
        <ProgressBar
          value={(index + 1) / steps.length}
          label={copy.stepOf(index + 1, steps.length)}
        />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: spacing.xxl, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={step} entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
          <StepView draft={draft} update={update} fieldError={fieldError} next={next} />
        </Animated.View>
      </ScrollView>
      <KeyboardStickyView offset={{ opened: spacing.md }}>
        <View style={{ gap: spacing.sm, paddingBottom: spacing.md, paddingTop: spacing.xs }}>
          {incomplete ? (
            <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
              {copy.errors.incomplete}
            </Text>
          ) : null}
          {save.isError ? (
            <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
              {saveErrorMessage(save.error)}
            </Text>
          ) : null}
          <Button
            title={
              isLast
                ? copy.finish
                : step === 'why' && !draft.why.trim()
                  ? copy.why.skip
                  : copy.continue
            }
            onPress={next}
            loading={save.isPending}
            disabled={problem?.kind === 'incomplete'}
          />
          {index === 0 ? (
            <Button
              title={copy.notYou}
              variant="quiet"
              onPress={() => {
                void signOut();
              }}
            />
          ) : null}
        </View>
      </KeyboardStickyView>
    </Screen>
  );
}
