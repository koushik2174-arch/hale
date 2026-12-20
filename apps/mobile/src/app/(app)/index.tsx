import { ScrollView, View } from 'react-native';
import { DayMeals, MealCapture } from '@/features/meals';
import { sessionCopy, useSessionStore } from '@/features/session';
import { localToday } from '@/shared/lib/format';
import { spacing } from '@/shared/theme';
import { Button, Screen, Text } from '@/shared/ui';

// Interim home for meal logging; the Today screen (step 6) replaces it.
export default function Home() {
  const signOut = useSessionStore((s) => s.signOut);
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ gap: spacing.lg, paddingVertical: spacing.lg }}>
        <Text variant="title">{sessionCopy.home.title}</Text>
        <DayMeals localDate={localToday()} />
        <Button title={sessionCopy.home.signOut} variant="quiet" onPress={() => void signOut()} />
      </ScrollView>
      <View style={{ paddingBottom: spacing.md }}>
        <MealCapture />
      </View>
    </Screen>
  );
}
