import { View } from 'react-native';
import { colors, radius, spacing } from '@/shared/theme';
import { Button, Icon, PressableScale, Text, TextField } from '@/shared/ui';
import { copy } from '../copy';
import type { ReportFlow } from '../hooks/use-report-flow';
import type { ReportDraft } from '../model/draft';
import type { DraftProblem } from '../model/draft';

/** Every value is shown and editable before saving: a misread number would steer targets. */
export function ConfirmValues({
  flow,
  draft,
  problem,
}: {
  flow: ReportFlow;
  draft: ReportDraft;
  problem: DraftProblem | null;
}) {
  return (
    <View style={{ gap: spacing.lg }}>
      <Text variant="body" color="textMuted">
        {draft.origin === 'read' ? copy.confirm.found(draft.rows.length) : copy.confirm.typed}
      </Text>
      <TextField
        label={copy.confirm.date}
        hint={copy.confirm.dateHint}
        value={draft.takenOn}
        inputMode="numeric"
        maxLength={10}
        error={problem === 'bad_date' ? copy.confirm.badDate : null}
        onChangeText={flow.setDate}
      />
      <View style={{ gap: spacing.xs }}>
        {draft.rows.map((row) => (
          <View
            key={row.key}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              paddingVertical: spacing.xs,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Text variant="callout" style={{ flex: 1 }}>
              {row.name}
            </Text>
            <View style={{ width: 92 }}>
              <TextField
                label={copy.confirm.value(row.name)}
                hideLabel
                value={row.value}
                inputMode="decimal"
                maxLength={8}
                onChangeText={(value) => {
                  flow.setValue(row.key, value);
                }}
              />
            </View>
            <Text variant="caption" color="textMuted" style={{ width: 52 }}>
              {row.unit}
            </Text>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={copy.confirm.remove(row.name)}
              hitSlop={8}
              style={{ padding: spacing.xxs, borderRadius: radius.pill }}
              onPress={() => {
                flow.remove(row.key);
              }}
            >
              <Icon name="close" size={18} color="textMuted" />
            </PressableScale>
          </View>
        ))}
      </View>
      {problem === 'nothing' ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.confirm.nothing}
        </Text>
      ) : null}
      {flow.saveFailure ? (
        <Text variant="callout" color="attention" accessibilityLiveRegion="polite">
          {copy.confirm.saveFailed[flow.saveFailure]}
        </Text>
      ) : null}
      <Button title={copy.confirm.save} loading={flow.saving} onPress={flow.save} />
    </View>
  );
}
