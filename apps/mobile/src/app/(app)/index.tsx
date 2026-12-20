import { View } from 'react-native';
import { sessionCopy, useSessionStore } from '@/features/session';
import { Button, Screen, Text } from '@/shared/ui';
import { spacing } from '@/shared/theme';

// Temporary home: onboarding (step 4) and Today (step 6) replace it.
export default function Home() {
  const signOut = useSessionStore((s) => s.signOut);
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <Text variant="title">{sessionCopy.home.title}</Text>
        <Button
          title={sessionCopy.home.signOut}
          variant="secondary"
          onPress={() => void signOut()}
        />
      </View>
    </Screen>
  );
}
