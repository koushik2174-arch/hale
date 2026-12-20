import { View } from 'react-native';
import { canOpenSettings, openSettings } from '@/shared/lib/settings';
import { colors, radius, shadows, spacing } from '@/shared/theme';
import { Button, Icon, PressableScale, Text } from '@/shared/ui';
import type { IconName } from '@/shared/ui';
import { DEFAULT_PHOTO_SOURCE } from '../api/media';
import { copy } from '../copy';
import type { MealCaptureApi } from '../hooks/use-meal-capture';

function DockButton({
  icon,
  label,
  hint,
  primary,
  onPress,
  onLongPress,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  primary?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityActions={onLongPress && hint ? [{ name: 'longpress', label: hint }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'longpress') onLongPress?.();
      }}
      onPress={onPress}
      onLongPress={onLongPress}
      containerStyle={{ flex: primary ? 1.4 : 1 }}
      style={{
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        borderRadius: radius.pill,
        backgroundColor: primary ? colors.primary : colors.fill,
      }}
    >
      <Icon name={icon} size={20} color={primary ? 'onPrimary' : 'text'} />
      <Text variant="calloutStrong" color={primary ? 'onPrimary' : 'text'}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Why capture couldn't start, with the ways forward that apply. */
function Notice({ capture }: { capture: MealCaptureApi }) {
  const { notice } = capture;
  if (!notice) return null;
  const denied = notice === 'camera_denied' || notice === 'mic_denied';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}
    >
      <Text variant="callout">{copy.notices[notice]}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {denied && canOpenSettings() ? (
          <Button title={copy.actions.openSettings} variant="secondary" onPress={openSettings} />
        ) : null}
        {notice === 'camera_denied' || notice === 'photo_failed' ? (
          <Button
            title={copy.actions.gallery}
            variant="secondary"
            onPress={() => {
              capture.snap('library');
            }}
          />
        ) : null}
        <Button title={copy.actions.typeInstead} variant="quiet" onPress={capture.typeInstead} />
        <Button title={copy.actions.dismiss} variant="quiet" onPress={capture.dismissNotice} />
      </View>
    </View>
  );
}

/** Snap · Say it · Type it: always one tap from logging. */
export function CaptureDock({ capture }: { capture: MealCaptureApi }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Notice capture={capture} />
      <View
        accessibilityRole="toolbar"
        accessibilityLabel={copy.dock.label}
        style={{
          flexDirection: 'row',
          gap: spacing.xs,
          padding: spacing.xs,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
          boxShadow: shadows.sheet,
        }}
      >
        <DockButton
          icon="camera"
          label={copy.dock.photo}
          hint={DEFAULT_PHOTO_SOURCE === 'camera' ? copy.dock.photoHint : undefined}
          primary
          onPress={() => {
            capture.snap(DEFAULT_PHOTO_SOURCE);
          }}
          onLongPress={() => {
            capture.snap('library');
          }}
        />
        <DockButton icon="mic" label={copy.dock.voice} onPress={capture.listen} />
        <DockButton icon="keyboard" label={copy.dock.type} onPress={capture.typeInstead} />
      </View>
    </View>
  );
}
