---
version: 1
slug: "app-app-layout-tsx"
primary_target: "app/app/_layout.tsx"
related_targets: []
---

# Phase-one visual foundation

## Scope and mode

- Scope: shared visual foundation for the existing Expo application; no feature-screen migration in this phase.
- Mode: Operate.
- Platform: adaptive iOS, Android, and development web.
- Audience: people hosting or joining a live quiz session from a phone, plus quiz authors managing a library.
- Primary job: start a quiz session, play a timed round, or practice without the interface competing with the task.
- Product constraint: preserve current routes, API contracts, socket events, authentication behavior, and data shapes.
- Product constraint: keep the app dark-only in this phase.

## Chosen direction

Mesa de ronda: a live game desk rather than a generic dashboard. The world contributes typography, a restrained palette, medium density, and one signature move—the `RondaRail` that carries the active round and its time pressure. Navigation and controls remain native and familiar.

The phase must provide the semantic tokens, typeface, safe-area/navigation integration, and reusable primitives needed by the later Home/Partida vertical slice. Existing feature screens remain behaviorally and visually unchanged until migrated in later phases.

## Signature interaction

`RondaRail` is the product-specific primitive delivered in phase one. It presents question position and time pressure as one continuous control, with restrained feedback and no decorative icon containers.

## Direction contract

THESIS: The quiz app is a live competition desk, not a dashboard; it refuses repeated blue hero slabs, rainbow action cards, pill-badge noise, and emoji iconography.

OWN-WORLD: True-black ground, near-black raised surfaces, one warm amber accent reserved for live-round and meaningful data emphasis, white-on-black primary controls, and a single geometric grotesk with compact numerals. Card radius is limited to 8, 12, and 16 px; elevation is a lightness step, not a resting shadow.

STORY: The product communicates the live round, the room code, and the scoreboard as its own visual language. A player should understand where they are and what happens next without learning a decorative system.

FIRST VIEWPORT: In the first migrated vertical slice, the safe-area-aware shell establishes one continuous ground; the active task and its primary action dominate; `RondaRail` carries round position and time pressure. This phase delivers the foundation and primitive, not that screen migration.

FORM: Code-led Operate foundation, using standard React Native controls and layout primitives; seed: none (unavailable).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved decisions

- The public product name and final wordmark remain unknown and are out of scope.
- Light mode remains outside this phase.
- Screen migration order follows the accepted proposal: Home and Partida first, then Library and Lobby, then Results and authoring flows.
