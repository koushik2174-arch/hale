import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { healthCopy } from '@/features/health';
import { todayCopy } from '@/features/today';
import { colors, spacing } from '@/shared/theme';
import { TabButton } from '@/shared/ui';

const TABS = [
  { name: 'index', href: '/', icon: 'today', label: todayCopy.tab },
  { name: 'health', href: '/health', icon: 'health', label: healthCopy.tab },
] as const;

/** The signed-in app: Today and Health, switched by a quiet bar at the bottom. */
export default function AppLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* minHeight 0: a long screen scrolls inside the slot instead of pushing the bar off. */}
      <TabSlot style={{ flex: 1, minHeight: 0 }} />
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
        {TABS.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
            <TabButton icon={tab.icon} label={tab.label} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}
