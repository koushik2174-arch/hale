/** Every string the session feature shows. See CLAUDE.md for the copy rules. */
export const copy = {
  brand: 'Hale',
  home: { title: 'Signed in', signOut: 'Sign out' },
  phone: {
    title: 'What’s your number?',
    body: 'It keeps your plan with you on any device. No code to wait for.',
    label: 'Mobile number',
    hint: '10-digit Indian mobile',
    placeholder: '98450 12345',
    continue: 'Continue',
    privacy: 'Your number stays with Hale. It is never sent to the AI.',
    demoNote: 'Demo build: anyone who enters this number opens this account.',
  },
  errors: {
    invalid: 'Enter a 10-digit Indian mobile number',
    offline: 'You’re offline. Check your connection, then try again.',
    slow: 'Hale is taking longer than usual. Try again in a moment.',
    rateLimited: 'Too many tries. Wait a minute, then try again.',
    generic: 'Couldn’t reach Hale. Try again in a moment.',
  },
} as const;
