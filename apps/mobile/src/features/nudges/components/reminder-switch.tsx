import { Linking, Switch, View } from 'react-native';
import { colors, spacing } from '@/shared/theme';
import { Button, Text } from '@/shared/ui';
import { copy } from '../copy';
import { useReminderSetting } from '../hooks/use-reminder-setting';
import { NUDGE_AT } from '../model/plan-nudges';

const clock = ({ hour, minute }: { hour: number; minute: number }) =>
  `${String(hour % 12 || 12)}:${String(minute).padStart(2, '0')}`;

/** The reminders row on Me: one switch, and a line that says exactly what it does. */
export function ReminderSwitch() {
  const { setting, set } = useReminderSetting();
  const on = setting.kind === 'ready' && setting.enabled;
  const detail =
    setting.kind === 'unsupported'
      ? copy.setting.unsupported
      : setting.kind === 'blocked'
        ? copy.setting.blocked
        : on
          ? copy.setting.on(clock(NUDGE_AT.lunch), clock(NUDGE_AT.dinner))
          : setting.kind === 'ready'
            ? copy.setting.off
            : '';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{copy.setting.label}</Text>
        <Text variant="callout" color="textMuted">
          {detail}
        </Text>
      </View>
      {setting.kind === 'blocked' ? (
        <Button
          title={copy.setting.openSettings}
          variant="quiet"
          onPress={() => void Linking.openSettings()}
        />
      ) : setting.kind === 'ready' ? (
        <Switch
          value={on}
          onValueChange={(next) => void set(next)}
          accessibilityLabel={copy.setting.label}
          accessibilityHint={detail}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={colors.surface}
        />
      ) : null}
    </View>
  );
}
