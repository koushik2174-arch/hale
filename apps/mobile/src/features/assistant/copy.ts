export const copy = {
  title: 'Ask Hale',
  label: 'Your question',
  placeholder: 'What should I eat for dinner?',
  hint: 'Hale sees today’s numbers and meals, never your name or number.',
  ask: 'Ask',
  askAgain: 'Ask something else',
  empty: 'Type a question first.',
  thinking: 'Looking at today…',
  suggestions: [
    'What should I eat for dinner?',
    'How do I get more protein today?',
    'Is chai with sugar okay on my plan?',
  ],
  failures: {
    ai_off: 'Ask needs the AI, which is switched off here. Your logging still works.',
    offline: 'You’re offline. Ask again once you’re connected.',
    busy: 'Hale couldn’t answer just now. Try again in a minute.',
    other: 'Couldn’t answer that just now. Try again.',
  },
  retry: 'Try again',
  call: (number: string) => `Call ${number}`,
} as const;
