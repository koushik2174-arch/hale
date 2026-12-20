import type { DailyTargets } from '@hale/contracts';
import { ScrollView, View } from 'react-native';
import { ReminderSwitch } from '@/features/nudges';
import { useMyPlan } from '@/features/plan';
import { useSessionStore } from '@/features/session';
import { ApiError } from '@/shared/lib/api-error';
import { formatNumber } from '@/shared/lib/format';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Screen, Text } from '@/shared/ui';
import { copy } from '../copy';

const ROWS = ['kcal', 'proteinG', 'carbsG', 'fatG', 'fiberG'] as const;

function Card({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        padding: spacing.lg,
        gap: spacing.md,
        boxShadow: shadows.card,
      }}
    >
      {children}
    </View>
  );
}

function TargetRows({ targets }: { targets: DailyTargets }) {
  return (
    <View>
      {ROWS.map((key, index) => (
        <View
          key={key}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingVertical: spacing.xs,
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: colors.border,
          }}
        >
          <Text variant="body" color="textMuted">
            {copy.plan.rows[key]}
          </Text>
          <Text variant="bodyStrong" style={{ fontVariant: ['tabular-nums'] }}>
            {key === 'kcal'
              ? copy.plan.kcal(formatNumber(targets.kcal))
              : copy.plan.grams(formatNumber(targets[key]))}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Me: the plan and the reasoning behind it, reminders, what happens to your data, sign out. */
export function MeScreen() {
  const plan = useMyPlan();
  const signOut = useSessionStore((s) => s.signOut);
  const offline =
    plan.isPaused ||
    (plan.isError && plan.error instanceof ApiError && plan.error.kind === 'offline');
  const data = plan.data;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={{ gap: spacing.xl, paddingVertical: spacing.lg }}>
        <Text variant="title" accessibilityRole="header">
          {data ? data.profile.name : copy.title}
        </Text>

        {!data && plan.isPending && !plan.isPaused ? (
          <View
            accessibilityElementsHidden
            style={{ height: 260, borderRadius: radius.xl, backgroundColor: colors.fill }}
          />
        ) : null}

        {!data && (plan.isError || plan.isPaused) ? (
          <View style={{ gap: spacing.md }}>
            <Text variant="body">{offline ? copy.states.offline : copy.states.loadFailed}</Text>
            <Button
              title={copy.states.retry}
              variant="secondary"
              onPress={() => void plan.refetch()}
              style={{ alignSelf: 'flex-start' }}
            />
          </View>
        ) : null}

        {data ? (
          <Card>
            <View style={{ gap: spacing.xxs }}>
              <Text variant="caption" color="textMuted">
                {copy.plan.heading}
              </Text>
              <Text variant="heading">{copy.plan.goal(data.profile.goal)}</Text>
              {data.profile.why ? (
                <Text variant="callout" color="textMuted">
                  {copy.plan.why(data.profile.why)}
                </Text>
              ) : null}
            </View>
            <TargetRows targets={data.targets} />
            <Text variant="callout" color="textMuted">
              {copy.plan.basis(
                formatNumber(data.targets.explanation.maintenanceKcal),
                data.targets.explanation.adjustmentKcal,
              )}
            </Text>
          </Card>
        ) : null}

        <Card>
          <ReminderSwitch />
        </Card>

        <View style={{ gap: spacing.xs }}>
          <Text variant="heading" accessibilityRole="header">
            {copy.data.heading}
          </Text>
          {copy.data.lines.map((line) => (
            <Text key={line} variant="callout" color="textMuted">
              {line}
            </Text>
          ))}
        </View>

        <Button
          title={copy.signOut}
          variant="secondary"
          onPress={() => void signOut()}
          style={{ alignSelf: 'flex-start' }}
        />
      </ScrollView>
    </Screen>
  );
}
