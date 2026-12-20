export const copy = {
  offer: {
    text: 'Want a reminder if you forget lunch or dinner? Two at most, only when something’s missing.',
    accept: 'Remind me',
    decline: 'Not now',
  },
  setting: {
    label: 'Meal reminders',
    on: (lunch: string, dinner: string) =>
      `Lunch at ${lunch}, dinner at ${dinner}, only when nothing’s logged.`,
    off: 'Off. Two a day at most when on.',
    unsupported: 'Reminders work in the Android and iOS app.',
    blocked: 'Notifications are off for Hale in your phone’s settings.',
    openSettings: 'Open Settings',
  },
  notification: (slot: 'lunch' | 'dinner') => ({
    title: slot === 'lunch' ? 'Lunch isn’t logged yet' : 'Dinner isn’t logged yet',
    body: 'A quick photo keeps today’s numbers right.',
  }),
} as const;
