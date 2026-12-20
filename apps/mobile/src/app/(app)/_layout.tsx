import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { healthCopy } from '@/features/health';
import { meCopy } from '@/features/me';
import { sessionCopy } from '@/features/session';
import { todayCopy } from '@/features/today';
import { colors, spacing } from '@/shared/theme';
import { TabButton, Text, useBreakpoint } from '@/shared/ui';

const TABS = [
  { name: 'index', href: '/', icon: 'today', label: todayCopy.tab },
  { name: 'health', href: '/health', icon: 'health', label: healthCopy.tab },
  { name: 'me', href: '/me', icon: 'me', label: meCopy.tab },
] as const;

const RAIL_WIDTH = 232;

/**
 * The signed-in app: Today, Health and Me. A quiet bar at the bottom on phones and tablets;
 * on desktop a side rail, so the content gets the full height and the width to use two columns.
 */
export default function AppLayout() {
  const insets = useSafeAreaInsets();
  const rail = useBreakpoint() === 'desktop';
  const triggers = TABS.map((tab) => (
    <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
      <TabButton icon={tab.icon} label={tab.label} layout={rail ? 'rail' : 'bar'} />
    </TabTrigger>
  ));

  return (
    <Tabs
      style={{
        flex: 1,
        flexDirection: rail ? 'row-reverse' : 'column',
        backgroundColor: colors.bg,
      }}
    >
      {/* minHeight 0: a long screen scrolls inside the slot instead of pushing the bar off. */}
      <TabSlot style={{ flex: 1, minHeight: 0 }} />
      {rail ? (
        // TabList must be a direct child of Tabs, or its triggers aren't registered.
        <TabList
          accessibilityRole="tablist"
          style={{
            flexDirection: 'column',
            justifyContent: 'flex-start',
            width: RAIL_WIDTH,
            borderRightWidth: 1,
            borderRightColor: colors.border,
            paddingTop: spacing.xxl,
            paddingHorizontal: spacing.md,
            gap: spacing.xxs,
          }}
        >
          {/* A brand mark, not a control: a tablist may only announce tabs. */}
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            variant="title"
            style={{ paddingHorizontal: spacing.md, marginBottom: spacing.xl }}
          >
            {sessionCopy.brand}
          </Text>
          {triggers}
        </TabList>
      ) : (
        <TabList
          accessibilityRole="tablist"
          style={{
            flexDirection: 'row',
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.bg,
            paddingBottom: Math.max(insets.bottom, spacing.xs),
          }}
        >
          {triggers}
        </TabList>
      )}
    </Tabs>
  );
}
