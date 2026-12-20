export const copy = {
  offer: {
    text: 'Want a reminder if you forget lunch or dinner? Two at most, only when something’s missing.',
    accept: 'Remind me',
    decline: 'Not now',
  },
  notification: (slot: 'lunch' | 'dinner') => ({
    title: slot === 'lunch' ? 'Lunch isn’t logged yet' : 'Dinner isn’t logged yet',
    body: 'A quick photo keeps today’s numbers right.',
  }),
} as const;
