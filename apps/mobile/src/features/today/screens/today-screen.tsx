import type { MealSlot } from '@hale/contracts';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { AskSheet } from '@/features/assistant';
import { NudgeOffer, useNudges } from '@/features/nudges';
import { CaptureDock, CaptureSheet, DEFAULT_PHOTO_SOURCE, useMealCapture } from '@/features/meals';
import { ApiError } from '@/shared/lib/api-error';
import { formatShortDate, localToday } from '@/shared/lib/format';
import { colors, radius, spacing } from '@/shared/theme';
import { Button, Screen, Text, useBreakpoint } from '@/shared/ui';
import { useToday } from '../api/use-today';
import { copy } from '../copy';
import { BriefCard } from '../components/brief-card';
import { FocusBars } from '../components/focus-bars';
import { MealTimeline } from '../components/meal-timeline';
import { Rings } from '../components/rings';
import { StreakChip } from '../components/streak-chip';
import { WeekStrip } from '../components/week-strip';

function Skeleton() {
  return (
    <View style={{ gap: spacing.lg }} accessibilityElementsHidden>
      {[48, 120, 176, 220].map((height) => (
        <View
          key={height}
          style={{ height, borderRadius: radius.lg, backgroundColor: colors.fill }}
        />
      ))}
    </View>
  );
}

/** Home: how the day is going, one thing to do next, and logging one tap away. */
export function TodayScreen() {
  const [date, setDate] = useState<string | null>(null);
  const today = useToday(date);
  // The current week stays put while looking back inside it; only older days move the strip.
  const home = useToday(null);
  // Desktop: the day's numbers on the left, the meals beside them, no scrolling between.
  const twoColumn = useBreakpoint() === 'desktop';
  const view = today.data;
  // Paused means the query knows there's no network; it never errors in that case.
  const offline =
    today.isPaused ||
    (today.isError && today.error instanceof ApiError && today.error.kind === 'offline');
  const failed = today.isError || today.isPaused;
  // A cached view from before midnight that couldn't be refreshed is shown as the past day it is.
  const isToday =
    view !== undefined &&
    view.isToday &&
    (today.isFetchedAfterMount || view.localDate === localToday(new Date()));
  const capture = useMealCapture({ logDate: isToday ? view.localDate : null });
  const [asking, setAsking] = useState(false);
  const nudges = useNudges(isToday ? view.meals.map((meal) => meal.slot) : null);
  const homeWeek = home.data?.week;
  const week =
    view && homeWeek?.some((d) => d.localDate === view.localDate) ? homeWeek : view?.week;

  const logFor = (slot?: MealSlot) => {
    capture.snap(DEFAULT_PHOTO_SOURCE, slot);
  };
  const briefSlot =
    view && (view.brief.kind === 'start_day' || view.brief.kind === 'missing_slot')
      ? view.brief.slot
      : undefined;

  return (
    <Screen edges={['top']} maxWidth={twoColumn ? 1040 : undefined}>
      <ScrollView
        contentContainerStyle={{ gap: spacing.xl, paddingVertical: spacing.lg }}
        refreshControl={
          <RefreshControl
            refreshing={today.isRefetching}
            onRefresh={() => void today.refetch()}
            tintColor={colors.primary}
          />
        }
      >
        {!view && today.isPending && !today.isPaused ? <Skeleton /> : null}

        {!view && failed ? (
          <View style={{ gap: spacing.md }}>
            <Text variant="body">{offline ? copy.states.offline : copy.states.loadFailed}</Text>
            <Button title={copy.states.retry} onPress={() => void today.refetch()} />
          </View>
        ) : null}

        {view ? (
          <>
            {failed ? (
              <Text variant="callout" color="textMuted" accessibilityLiveRegion="polite">
                {offline ? copy.states.offline : copy.states.loadFailed}
              </Text>
            ) : null}
            <View style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Text variant="title" style={{ flex: 1 }} accessibilityRole="header">
                  {isToday ? copy.greeting(view.hour, view.name) : formatShortDate(view.localDate)}
                </Text>
                <StreakChip streak={view.streak} />
              </View>
              <WeekStrip
                days={week ?? view.week}
                selected={view.localDate}
                onSelect={(picked) => {
                  setDate(picked === homeWeek?.at(-1)?.localDate ? null : picked);
                }}
              />
              {!isToday ? (
                <Button
                  title={copy.backToToday}
                  variant="quiet"
                  onPress={() => {
                    setDate(null);
                  }}
                  style={{ alignSelf: 'flex-start' }}
                />
              ) : null}
            </View>

            <BriefCard
              brief={view.brief}
              onAsk={
                isToday
                  ? () => {
                      setAsking(true);
                    }
                  : null
              }
              onAction={() => {
                logFor(briefSlot);
              }}
            />

            {nudges.offer ? (
              <NudgeOffer onAccept={() => void nudges.accept()} onDecline={nudges.decline} />
            ) : null}

            <View
              style={
                twoColumn
                  ? { flexDirection: 'row', gap: spacing.xxl, alignItems: 'flex-start' }
                  : { gap: spacing.xl }
              }
            >
              <View style={{ gap: spacing.xl, flex: twoColumn ? 1 : undefined }}>
                <Rings
                  kcal={view.eaten.kcal}
                  kcalTarget={view.targets.kcal}
                  proteinG={view.eaten.proteinG}
                  proteinTarget={view.targets.proteinG}
                />
                <FocusBars focus={view.focus} />
              </View>
              <View style={{ flex: twoColumn ? 1 : undefined }}>
                <MealTimeline
                  localDate={view.localDate}
                  meals={view.meals}
                  canLog={isToday}
                  onLog={logFor}
                />
              </View>
            </View>
          </>
        ) : null}
      </ScrollView>

      {isToday || (!view && !failed) ? (
        <View style={{ paddingBottom: spacing.md }}>
          <CaptureDock capture={capture} />
        </View>
      ) : null}
      <CaptureSheet capture={capture} />
      <AskSheet
        open={asking}
        onClose={() => {
          setAsking(false);
        }}
      />
    </Screen>
  );
}
