import type { ActiveFocus, Report, SuggestedFocus } from '@hale/contracts';
import { View } from 'react-native';
import { formatShortDate } from '@/shared/lib/format';
import { colors, radius, spacing } from '@/shared/theme';
import { Text } from '@/shared/ui';
import { copy } from '../copy';
import { FocusOffer } from './focus-offer';
import { MarkerCard } from './marker-card';

/** Summary first, then what's worth a look (explained), then what's fine (compact). */
export interface FocusControl {
  active: readonly ActiveFocus[];
  busy: boolean;
  failed: boolean;
  onChange: (next: SuggestedFocus[]) => void;
}

export function ReportView({
  report,
  focus,
  onlyReport,
}: {
  report: Report;
  focus: FocusControl;
  /** The first report: there's nothing to compare with yet. */
  onlyReport: boolean;
}) {
  const look = report.results.filter((r) => r.status === 'low' || r.status === 'high');
  const good = report.results.filter((r) => r.status === 'in_range');
  const unknown = report.results.filter((r) => r.status === 'unknown');
  const critical = report.results.some((r) => r.critical);
  const nameOf = (marker: string) =>
    report.results.find((r) => r.markerId === marker)?.name ?? marker;

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xxs }}>
        <Text variant="caption" color="textMuted">
          {copy.takenOn(formatShortDate(report.takenOn))}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {copy.summary(look.length, good.length)}
        </Text>
      </View>

      {critical ? (
        <View
          accessibilityRole="alert"
          style={{
            padding: spacing.md,
            borderRadius: radius.lg,
            borderLeftWidth: 4,
            borderLeftColor: colors.attention,
            backgroundColor: colors.surface,
          }}
        >
          <Text variant="calloutStrong" color="attention">
            {copy.critical}
          </Text>
        </View>
      ) : null}

      <FocusOffer
        suggested={report.suggestedFocus}
        active={focus.active}
        markerName={nameOf}
        busy={focus.busy}
        failed={focus.failed}
        onChange={focus.onChange}
      />

      {look.length > 0 ? (
        <Section title={copy.sections.look}>
          {look.map((r) => (
            <MarkerCard key={`${r.name}-${String(r.value)}`} result={r} expanded />
          ))}
        </Section>
      ) : null}
      {good.length > 0 ? (
        <Section title={copy.sections.good}>
          {good.map((r) => (
            <MarkerCard key={`${r.name}-${String(r.value)}`} result={r} expanded={false} />
          ))}
        </Section>
      ) : null}
      {unknown.length > 0 ? (
        <Section title={copy.sections.unknown}>
          {unknown.map((r) => (
            <MarkerCard key={`${r.name}-${String(r.value)}`} result={r} expanded={false} />
          ))}
        </Section>
      ) : null}

      {onlyReport ? (
        <Text variant="callout" color="textMuted">
          {copy.trendsHint}
        </Text>
      ) : null}
      <Text variant="caption" color="textMuted">
        {copy.disclaimer}
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
