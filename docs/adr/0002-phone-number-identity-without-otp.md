# 2. Phone number as identity, without OTP

Date: 2026-12-20 · Status: accepted

## Context

The brief says login is optional but data must survive reopening the app. We want data to follow
a person across devices (phone and desktop web), and reviewers must be able to get in quickly.
Sending OTPs needs a paid SMS provider and slows every review session.

## Decision

A person is identified by their mobile number (E.164, +91 only for now). Entering it returns a
30-day signed session token carrying only the user id. Verification sits behind an
`IdentityVerifier` port whose current implementation, `NoOtpVerifier`, accepts every number.

## Consequences

- **Anyone who types your number is you.** This build is a demo: do not enter real health data.
  The README says so, and demo profiles use obviously fake numbers.
- Hiding whether a number is new would not protect anything (the token is the bigger exposure),
  so the API keeps `isNew`; it drives the onboarding-vs-welcome-back screen.
- Identify is rate-limited (10 per minute per address) and the rest of the API requires a token.
- Real OTP later = a new `SmsOtpVerifier` class wired in `identity.module.ts`; no use case changes.
