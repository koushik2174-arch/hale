import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { clearNudges } from '@/features/nudges';
import { clearOnboarding, useOnboardingHydrated, useRevealing } from '@/features/onboarding';
import { onSignOut, useRefreshSession, useSessionStore } from '@/features/session';
import {
  PERSIST_MAX_AGE_MS,
  queryClient,
  queryPersister,
  shouldPersistQuery,
} from '@/shared/lib/query-client';
import { installFocusRing } from '@/shared/lib/focus-ring';
import { routeArea } from '@/shared/lib/route-access';
import { colors } from '@/shared/theme';

void SplashScreen.preventAutoHideAsync();

function Routes() {
  const session = useSessionStore((s) => s.session);
  useRefreshSession();
  const revealing = useRevealing(session.status === 'signedIn' ? session.user.id : null);
  const area = routeArea({
    signedIn: session.status === 'signedIn',
    onboarded: session.status === 'signedIn' && session.user.onboarded,
    revealing,
  });

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={area === 'sign-in'}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'onboarding'}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="plan-reveal" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={area === 'app'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
  });
  const sessionStatus = useSessionStore((s) => s.session.status);
  const hydrate = useSessionStore((s) => s.hydrate);
  const onboardingHydrated = useOnboardingHydrated();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Keyboard users on the web get a visible focus ring.
  useEffect(installFocusRing, []);
  // Per-person answers on this device go when the person signs out.
  useEffect(() => onSignOut(clearOnboarding), []);
  // Reminders belong to the person who turned them on.
  useEffect(
    () =>
      onSignOut(() => {
        void clearNudges();
      }),
    [],
  );

  // A font failure falls back to system fonts rather than holding the splash forever.
  const ready =
    (fontsLoaded || fontError !== null) && sessionStatus !== 'loading' && onboardingHydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: queryPersister,
            maxAge: PERSIST_MAX_AGE_MS,
            dehydrateOptions: {
              shouldDehydrateQuery: (query) =>
                query.state.status === 'success' && shouldPersistQuery(query.queryKey),
            },
          }}
        >
          <StatusBar style="dark" />
          <Routes />
        </PersistQueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
