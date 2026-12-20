import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { formatShortDate } from '@/shared/lib/format';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Icon, PressableScale, Screen, Text } from '@/shared/ui';
import { ApiError } from '@/shared/lib/api-error';
import { useDeleteReport, useFocus, useReport, useReports, useSetFocus } from '../api/use-reports';
import { ReportSheet } from '../components/report-sheet';
import { ReportView } from '../components/report-view';
import { copy } from '../copy';
import { useReportFlow } from '../hooks/use-report-flow';

function UploadActions({ flow }: { flow: ReturnType<typeof useReportFlow> }) {
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
      <Button title={copy.empty.pdf} onPress={flow.pdf} />
      <Button title={copy.empty.photo} variant="secondary" onPress={flow.photo} />
      <Button title={copy.empty.type} variant="quiet" onPress={flow.type} />
    </View>
  );
}

/** Lab reports: upload one, see what matters, and turn it into daily food targets. */
export function HealthScreen() {
  const reports = useReports();
  const [selected, setSelected] = useState<string | null>(null);
  const flow = useReportFlow(setSelected);
  const list = reports.data ?? [];
  const shownId = selected ?? list[0]?.id ?? null;
  const report = useReport(shownId);
  const remove = useDeleteReport();
  const focus = useFocus();
  const setFocus = useSetFocus();
  // Deleting medical history takes a second, deliberate tap.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const offline =
    (reports.isError && reports.error instanceof ApiError && reports.error.kind === 'offline') ||
    reports.isPaused;
  const shown = list.find((item) => item.id === shownId);

  return (
    <Screen edges={['top']}>
      <ScrollView
        contentContainerStyle={{ gap: spacing.xl, paddingVertical: spacing.lg }}
        refreshControl={
          <RefreshControl
            refreshing={reports.isRefetching}
            onRefresh={() => void reports.refetch()}
            tintColor={colors.primary}
          />
        }
      >
        <Text variant="title" accessibilityRole="header">
          {copy.title}
        </Text>

        {offline ? (
          <Text variant="callout" color="textMuted" accessibilityLiveRegion="polite">
            {copy.offline}
          </Text>
        ) : null}

        {reports.isPending && !reports.isPaused ? (
          <View style={{ height: 180, borderRadius: radius.lg, backgroundColor: colors.fill }} />
        ) : null}

        {reports.isError && !reports.data && !offline ? (
          <View style={{ gap: spacing.md }}>
            <Text variant="body">{copy.loadFailed}</Text>
            <Button title={copy.retry} onPress={() => void reports.refetch()} />
          </View>
        ) : null}

        {reports.isSuccess && list.length === 0 ? (
          <View
            style={{
              gap: spacing.md,
              padding: spacing.lg,
              borderRadius: radius.xl,
              backgroundColor: colors.surface,
              boxShadow: shadows.card,
            }}
          >
            <Icon name="document" size={28} color="primary" />
            <Text variant="heading">{copy.empty.title}</Text>
            <Text variant="body" color="textMuted">
              {copy.empty.body}
            </Text>
            <UploadActions flow={flow} />
            <Text variant="caption" color="textMuted">
              {copy.empty.privacy}
            </Text>
          </View>
        ) : null}

        {report.data ? (
          <ReportView
            report={report.data}
            onlyReport={list.length === 1}
            focus={{
              active: focus.data ?? [],
              busy: setFocus.isPending || focus.isPending,
              failed: setFocus.isError,
              onChange: (next) => {
                setFocus.mutate(next);
              },
            }}
          />
        ) : null}
        {shownId && report.isError ? (
          <View style={{ gap: spacing.md }}>
            <Text variant="body">{copy.loadFailed}</Text>
            <Button title={copy.retry} onPress={() => void report.refetch()} />
          </View>
        ) : null}

        {list.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">{copy.another}</Text>
            <UploadActions flow={flow} />
          </View>
        ) : null}

        {list.length > 1 ? (
          <View style={{ gap: spacing.xs }}>
            <Text variant="heading" accessibilityRole="header">
              {copy.history}
            </Text>
            {list.map((item) => (
              <PressableScale
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: item.id === shownId }}
                onPress={() => {
                  setSelected(item.id);
                  setConfirmingDelete(false);
                }}
                style={{
                  flexDirection: 'row',
                  padding: spacing.md,
                  borderRadius: radius.lg,
                  backgroundColor: item.id === shownId ? colors.surface : 'transparent',
                }}
              >
                <Text variant="calloutStrong" style={{ flex: 1 }}>
                  {formatShortDate(item.takenOn)}
                </Text>
                <Text variant="callout" color="textMuted">
                  {copy.summary(item.needsLook, item.inRange)}
                </Text>
              </PressableScale>
            ))}
          </View>
        ) : null}

        {shownId && shown ? (
          <View style={{ gap: spacing.xs }}>
            {confirmingDelete ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: spacing.sm,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <Text variant="callout" style={{ flexBasis: '100%' }}>
                  {copy.confirmDelete(formatShortDate(shown.takenOn))}
                </Text>
                <Button
                  title={copy.deleteReport}
                  variant="secondary"
                  loading={remove.isPending}
                  onPress={() => {
                    remove.mutate(shownId, {
                      onSuccess: () => {
                        setSelected(null);
                        setConfirmingDelete(false);
                      },
                    });
                  }}
                />
                <Button
                  title={copy.keep}
                  variant="quiet"
                  onPress={() => {
                    setConfirmingDelete(false);
                  }}
                />
              </View>
            ) : (
              <Button
                title={copy.deleteReport}
                variant="quiet"
                onPress={() => {
                  setConfirmingDelete(true);
                }}
                style={{ alignSelf: 'flex-start' }}
              />
            )}
            {remove.isError ? (
              <Text variant="callout" color="attention">
                {copy.deleteFailed}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      <ReportSheet flow={flow} />
    </Screen>
  );
}
