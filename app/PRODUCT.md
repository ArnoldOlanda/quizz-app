# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Primary users create or join live quiz sessions from a phone, usually with a group, and use solo practice when no session is available. Quiz authors create and maintain question sets, including using the AI-assisted generation flow. The product is also used in a desktop web browser for development and administration.

## Product Purpose

The product lets people host, join, and practice quiz sessions. A host selects a quiz, shares a room code, starts a synchronized round, and sees the final ranking; players join with the code, answer timed questions, and follow the live leaderboard.

Success means a new player can understand how to join or start a quiz in seconds, while an active round remains legible under time pressure and the result is immediately understandable.

## Positioning

The product combines live multiplayer quiz rooms, authored question libraries, and solo practice in one mobile experience. Its distinguishing mechanism is the synchronized room: the same quiz moves from library to lobby to timed round to shared ranking.

## Operating Context

The primary context is a phone held one-handed during a social session. A room code must be read aloud or copied quickly, questions must remain scannable while a timer is running, and the host must be able to understand when the room is ready to start. The app also supports desktop web use, but the interaction model remains mobile-first.

The current product voice is informal Argentine Spanish and must remain consistent with existing interface copy.

## Capabilities and Constraints

- Authentication, account recovery, and email verification.
- Quiz and question authoring, including AI-assisted generation.
- Quiz categories, difficulty levels, and personal libraries.
- Eight-character room codes, multiplayer lobbies, and host controls.
- Synchronized live rounds, timed questions, answer feedback, and rankings.
- Solo practice with a local answer-review summary.
- Expo Router navigation, React Native UI, Zustand state, React Query data access, and Socket.IO events.
- The app is currently dark-only. Light mode is not part of the first visual-foundation phase.
- Public product naming and a final wordmark remain open; implementation must not invent either.
- Phase one must preserve routes, navigation destinations, API contracts, socket events, authentication behavior, and data shapes.

## Brand Commitments

The approved visual direction for the refactor is **Mesa de ronda**: the product should feel like a live game desk rather than a generic dashboard. It uses true-black surfaces, restrained color, typographic hierarchy, and product-specific cues for the active round, room code, and scoreboard.

The direction does not change the informal Spanish voice. It also does not permit invented statistics, testimonials, customer claims, or visual assets presented as the product’s own.

## Evidence on Hand

- Implemented product routes and copy under `app/app/`.
- Type and API contracts under `app/types/` and `api/src/`.
- Running local API and Expo web development environments.
- No validated testimonials, usage metrics, customer logos, or final brand asset set.

## Product Principles

1. Keep the live round and the next useful action unmistakable.
2. Show real state and real data; never decorate empty accounts with invented progress.
3. Preserve platform-native navigation, safe areas, and accessible interaction patterns.
4. Use color and elevation to communicate state, not to fill space.
5. Let the same visual grammar carry library, room, practice, and results contexts.

## Accessibility & Inclusion

Interactive targets must meet at least 44×44 pt on iOS and 48×48 dp on Android. Text and controls must preserve readable contrast in dark mode. Meaning must not depend on color alone. Interactive elements require accessible names and roles, and motion must respect reduced-motion preferences. Layouts must accommodate larger system text sizes and device safe-area insets.
