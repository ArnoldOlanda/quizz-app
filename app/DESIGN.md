---
name: Mesa de ronda
description: Live game desk for the quiz app — true-black surfaces, one amber accent, Space Grotesk.
colors:
  mesa-canvas: "#000000"
  mesa-surface: "#0B0B0C"
  mesa-surface-raised: "#151518"
  mesa-border: "#232329"
  mesa-border-strong: "#3B3B45"
  mesa-text: "#F4F4F6"
  mesa-text-muted: "#A6A6B0"
  mesa-text-subtle: "#858591"
  mesa-accent: "#F5A524"
  mesa-accent-surface: "#231803"
  mesa-primary: "#FFFFFF"
  mesa-on-primary: "#0A0A0A"
  mesa-success: "#3FC08A"
  mesa-success-surface: "#0C2419"
  mesa-danger: "#F2555A"
  mesa-danger-surface: "#2A1013"
  mesa-warning: "#D9C64E"
  mesa-warning-surface: "#262008"
typography:
  display:
    fontFamily: "Space Grotesk"
    fontSize: "32px"
    fontWeight: "600"
  title:
    fontFamily: "Space Grotesk"
    fontSize: "24px"
    fontWeight: "600"
  heading:
    fontFamily: "Space Grotesk"
    fontSize: "20px"
    fontWeight: "600"
  body:
    fontFamily: "Space Grotesk"
    fontSize: "16px"
    fontWeight: "400"
  label:
    fontFamily: "Space Grotesk"
    fontSize: "14px"
    fontWeight: "500"
  caption:
    fontFamily: "Space Grotesk"
    fontSize: "12px"
    fontWeight: "400"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  xxxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.mesa-primary}"
    textColor: "{colors.mesa-on-primary}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.mesa-surface-raised}"
    textColor: "{colors.mesa-text}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
    height: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.mesa-text-muted}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
    height: "48px"
  button-danger:
    backgroundColor: "{colors.mesa-danger-surface}"
    textColor: "{colors.mesa-danger}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
    height: "48px"
  input-field:
    backgroundColor: "{colors.mesa-surface}"
    textColor: "{colors.mesa-text}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: "48px"
  surface-default:
    backgroundColor: "{colors.mesa-surface}"
    rounded: "{rounded.md}"
    padding: "16px"
  surface-raised:
    backgroundColor: "{colors.mesa-surface-raised}"
    rounded: "{rounded.md}"
    padding: "16px"
  difficulty-tag:
    backgroundColor: "{colors.mesa-success-surface}"
    textColor: "{colors.mesa-success}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  answer-option-idle:
    backgroundColor: "{colors.mesa-surface}"
    textColor: "{colors.mesa-text}"
    rounded: "{rounded.md}"
    padding: "12px"
    height: "44px"
  answer-option-correct:
    backgroundColor: "{colors.mesa-success-surface}"
    textColor: "{colors.mesa-success}"
    rounded: "{rounded.md}"
    padding: "12px"
    height: "44px"
  answer-option-incorrect:
    backgroundColor: "{colors.mesa-danger-surface}"
    textColor: "{colors.mesa-danger}"
    rounded: "{rounded.md}"
    padding: "12px"
    height: "44px"
  screen-header:
    backgroundColor: "{colors.mesa-canvas}"
    textColor: "{colors.mesa-text}"
    padding: "0 16px 12px"
  tab-bar:
    backgroundColor: "{colors.mesa-surface}"
    textColor: "{colors.mesa-accent}"
    height: "56px"
---

# Design System: Mesa de ronda

## Overview

**Creative North Star: "The Live Game Desk"**

Mesa de ronda treats the app as the surface of a live competition rather than a dashboard of cards. A quiz session has a physical quality: a room code that gets read aloud, a round that advances, a clock that runs down, a leaderboard that settles. The system is built around those three facts — the round, the code, the scoreboard — and everything else stays out of the way.

The ground is true black and depth comes only from lightness. That is not a stylistic flourish: a player looking at a phone in a dim room, mid-round, under a timer, needs the question and the remaining time to be the only things that glow. A colored header slab, a grid of tinted cards, or a floating gradient would all compete with the thing the player is actually reading.

Restraint is the discipline that makes this work. One saturated amber accent exists in the entire product and it is spent on the live round: the current progress in `RondaRail`, the selected answer, the active tab. Status colors appear only when there is an outcome to report, and every status carries a written sign so the meaning survives without color.

**Key Characteristics:**

- True-black ground; depth by lightness, never by a resting shadow.
- One amber accent, reserved for live-round state.
- A single geometric grotesk (Space Grotesk) with compact numerals.
- Three radii only: 8, 12 and 16 px.
- Meaning never depends on color alone — every state is written out.

## Colors

A neutral near-black palette carries every surface, with a single warm amber reserved for the live round and three semantic hues for outcomes.

### Primary

- **Round Amber** (`#F5A524`): the current progress of a round, the selected answer, the active tab. It is the only saturated brand color, so its appearance always means "this is live now".

### Secondary

- **Round Amber, pressed** (`#C9821A`): the pressed state of an amber control.
- **Amber Zone** (`#231803`): a quiet amber-tinted surface for grouping live state without emitting light.

### Tertiary

- **Table White** (`#FFFFFF`): the primary control fill. Buttons invert to white-on-black so the main action is unmistakable without adding a second hue.
- **Table White, pressed** (`#DEDEE3`).

### Neutral

- **Desk Black** (`#000000`): the canvas. Every screen sits on it.
- **Desk Surface** (`#0B0B0C`): cards, inputs, sheet backgrounds, and the tab bar.
- **Desk Surface Raised** (`#151518`): a second elevation step for panels that sit on a surface.
- **Hairline** (`#232329`): separators and resting control edges.
- **Focused Edge** (`#3B3B45`): focused or selected control outlines.
- **Chalk** (`#F4F4F6`): primary text.
- **Chalk Muted** (`#A6A6B0`): secondary text and default icons.
- **Chalk Subtle** (`#858591`): metadata and hints. Still above 4.5:1 on every surface it uses.
- **Ink** (`#0A0A0A`): text placed on an inverted white or amber surface.

### Status

- **Correct Green** (`#3FC08A`) on **Green Zone** (`#0C2419`).
- **Wrong Red** (`#F2555A`) on **Red Zone** (`#2A1013`).
- **Caution Yellow** (`#D9C64E`) on **Yellow Zone** (`#262008`). Held at least 8° of hue away from the amber so the accent stays unique.

### Named Rules

**The One Voice Rule.** The amber accent appears on the live round and nowhere else. If a screen shows the accent three times, the third one is decoration — remove it.

**The Neutral Ground Rule.** Every neutral role stays under 0.25 saturation. Color that is not a status never appears on a surface.

**The Written Sign Rule.** Green and red always ship with a word — "Correcta", "Incorrecta", "Últimos". A color that carries meaning alone is a colorblind failure and a grayscale failure.

### Legacy compatibility palette

The frozen pre-refactor palette (`#444444` ground, `#4DA3D9` blue, `#8B5CF6` violet, and the rest) is gone. It was a temporary compatibility surface for the screens that had not been migrated yet; with the last of them migrated, `legacyColors` and the `Colors` re-export of `@/constants/theme` were deleted, together with the scaffolding that read them. Every color in the app now comes from the semantic roles above.

## Typography

**Display Font:** Space Grotesk (bundled locally, weights 400 / 500 / 600)
**Body Font:** Space Grotesk
**Label/Mono Font:** Space Grotesk

**Character:** A geometric grotesk with squared terminals and compact numerals. It reads like a scoreboard rather than a brochure: neutral, legible at speed, and it holds its shape at small sizes when a timer is running.

### Hierarchy

- **Display** (600, 32px): the largest figure on a screen. Reserved for the round result and the primary number of a scoreboard.
- **Title** (600, 24px): screen titles and the one dominant message on a surface.
- **Heading** (600, 20px): a section or block title.
- **Body** (400, 16px): questions, option text, and paragraph copy. Keep measures under 75 characters.
- **Label** (500, 14px): field labels, button labels, and row metadata that must stay readable.
- **Caption** (400, 12px): helper text, counts, and secondary metadata. Never below 12px.

### Named Rules

**The Six-Step Rule.** Six sizes exist: 12, 14, 16, 20, 24 and 32 px. Anything outside that scale is a new decision, not a small one.

**The Sentence-Case Rule.** No uppercase transforms and no letter spacing on labels. Difficulty reads "Fácil", never "FÁCIL" — tracked capitals are a costume, not a hierarchy.

**The Weight Ceiling.** 600 is the heaviest weight. There is no bold. Hierarchy comes from size and color, not from weight alone.

## Layout

One spacing scale on a 4px base: 4, 8, 12, 16, 24, 32, 48 px. Everything is a multiple of four, so rhythm is consistent across screens without a token lookup.

Screen margins are 16px on a phone. Sections are separated by more space than the gaps inside them — the gap between two blocks is always clearly larger than the gap between two elements of the same block.

Safe areas are read from the platform insets, never hardcoded. The top inset belongs to the header and the bottom inset to the footer; a fixed padding value is a bug on any device with a notch or a home indicator.

Density is medium: list rows sit at 44px minimum, two-line rows at 56–72px, and a list starts within the top 60% of the screen so the first content is visible without scrolling.

## Elevation & Depth

This system has **no shadows at rest**. Depth is a lightness step and nothing else: the canvas is `#000000`, a surface is `#0B0B0C`, and a raised panel is `#151518`. A card on the black ground is distinguishable because it is a different value of black, not because it floats above it.

Borders are hairlines at `#232329`, used for separators and resting control edges rather than to outline every card. A surface separated by a tone step does not also need a border.

## Shapes

Corner language is deliberately narrow: three radii only — 8 px for controls and tags, 12 px for surfaces and options, 16 px for larger containers. Pick one and stop; a fourth radius is a decision nobody made.

Full pills are not part of the vocabulary. Difficulty is a small square-cornered tile, not a lozenge, and no radius is ever fully rounded.

The letter marker on an answer option is a 32px square outline with a neutral fill. It is geometry, not an icon bubble.

## Components

### Buttons

- **Shape:** gently curved edges (8px radius), 44px small and 48px medium.
- **Primary:** white fill (`#FFFFFF`) with ink text (`#0A0A0A`). The only inverted control in the product.
- **Secondary:** raised surface (`#151518`) with a hairline edge and chalk text.
- **Ghost:** no fill, muted text, for tertiary actions.
- **Emphasis between sibling actions:** when two actions compete on one screen, the one the product wants chosen takes Primary and the other drops to Ghost. In quiz authoring, "Generar con IA" is Primary and "Agregar pregunta" is Ghost.
- **Danger:** the red zone surface with a red hairline edge and red text, for destructive actions only.
- **Press:** a restrained scale to 0.97. **Focus and disabled** are explicit states, and loading exposes a busy accessibility state while blocking presses.
- Icons are 16–18px, one set, never inside a colored square.

### Cards / Containers

- **Corner Style:** 12px radius, 16px for larger containers.
- **Background:** surface or raised surface. Never a shadow.
- **Border:** none by default; a hairline only when a separator is needed.
- **Internal Padding:** 16px.

### Inputs / Fields

- **Style:** 48px minimum height, 8px radius, surface fill, 1px hairline border, 12px horizontal padding.
- **Label:** always visible above the field at 14px. It never floats into the input.
- **Focus:** the border steps up to the focused edge color. No glow.
- **Error:** the border turns danger red and a visible message with an alert role appears directly beneath the field.
- **Password:** the field keeps the secure entry and its reveal control is an eye icon (`eye-outline` / `eye-off-outline`) whose state is announced through the accessibility label ("Mostrar contraseña" / "Ocultar contraseña"). The icon replaces the written "Mostrar" / "Ocultar" because that text was clipped on Android.

### Chips / Tags

- **Style:** square-cornered (8px radius), pale status surface, matching status ink, sentence case, 12px text.
- Difficulty owns the only three status tones: easy is green, medium is yellow, hard is red.
- The difficulty selector keeps neutral options (no status fill) and pairs each written label with an emoji: 😌 Fácil, 🤔 Media, 🔥 Difícil. The emoji is decorative and hidden from assistive technology.

### Answer options

- **Style:** 12px radius, 1px border, 44px minimum height, 12px padding.
- **Idle:** surface fill, hairline border, chalk text. All four options look identical.
- **Selected:** raised surface with an amber border — the accent marking the player's own live choice.
- **Correct / Incorrect:** green and red zones with a hairline edge, plus the written sign "Correcta" or "Incorrecta".
- The letter marker is a 32px square outline with a neutral fill in every state.

### RondaRail

- The signature control for the live round and solo practice: the round position, the remaining time, and the progress of the current question read as one continuous rail.
- **Track:** 4px tall, hairline background, amber fill for the current progress.
- **Time:** a `m:ss` readout with the limit beside it. Under a quarter of the limit it switches to the red zone and prefixes "Últimos", so the pressure is readable without relying on the color.
- **Zero-total** rounds read "Sin preguntas" with an empty track; a zero limit reads "Sin límite".

### Screen header

- A compact title at 24px on the canvas, with an optional subtitle and one trailing action.
- The top safe-area inset is reserved from the platform, never a fixed value.
- No hero slab, no eyebrow, no gradient, no oversized greeting.

### Empty state

- A title, supporting copy, and one clear next action.
- No icon bubble. A generic glyph in a colored square says nothing about the round, the library, or the room.

### Bottom sheets

- One chrome for every sheet: the desk surface, the 16px top radii, the hairline edge, the handle, the backdrop that closes on a press, and the header with the title, the subtitle and a written close action.
- A sheet carries one task — the quiz data, a manual question, the AI generation — and the screen behind it keeps the list and the actions.
- The action of a sheet belongs to the bottom of the sheet, inside its frame. A sheet never pushes its action past the frame.
- A sheet that carries a form scrolls its body, and the sheet's pan gesture stays disabled so the content scrolls on Android (gorhom#1801).
- Two sheets are never open at the same time: the one that opens closes the other, and a sheet presented from another one waits for the first to be dismissed.

### Navigation

- A bottom tab bar on the surface color with a hairline top edge; the active tab carries the amber accent and the inactive one muted chalk.
- Icons are outline, one set, 16px, never in a colored container.

## Migrated screens

The migration runs screen by screen. A screen counts as migrated when it consumes only the semantic tokens and the shared primitives, and when its layout no longer carries a hero slab, a per-option rainbow, a pill badge, a decorative emoji, an icon inside a colored square, a gradient or a resting shadow.

**On the system:**

- **Home** — the room code through a labelled field, the primary action through `AppButton`, no invented statistics.
- **Room lobby** — the room code as the dominant readout, the player list and the selected quiz through `Surface` and `DifficultyTag`, the host actions through `AppButton`.
- **Live round** — `RondaRail` for the round position and the clock, `AnswerOption` for the four answers, and no outcome until the game ends: after answering the player only sees "Respuesta enviada" (or "Tiempo agotado"), and the ranking between questions shows written positions only, with no points. Correctness never travels to the client mid-game.
- **Final results** — the winner announced in writing at the display scale, the player's own figures, the ranking with written positions, a collapsed "Ver mis respuestas" disclosure (announces its expanded state) that lists every question with the player's answer, the correct one by its text and a written "Correcta" / "Incorrecta" / "Sin respuesta" mark, with loading and error states written out, and the footer action through `AppButton`.
- **Quiz picker modal** — the shared modal that opens from Home, with `DifficultyTag`, `QuizRow`, `EmptyState` and `AppButton`.
- **Quizzes library** — the count of the library and the create action through `ScreenHeader` and `AppButton`, the difficulty filter as a written control that announces the active one, the quizzes as `QuizRow` rows separated by hairlines, the per-quiz actions in a raised `Surface` panel, and the two empty cases through `EmptyState`.
- **Quiz detail** — a read-only view of the answer key: the quiz name through `ScreenHeader`, the difficulty through `DifficultyTag`, every question on a `Surface` and its four options through the read-only `AnswerOption`, which names the correct one with the sign "Correcta".
- **Solo practice** — the position of the round through `RondaRail` with no time limit, the four answers through `AnswerOption`, the outcome written out with the correct answer named by its text, the figures of the round as value and label, the review naming both answers with their text, and the footer actions through `AppButton`.
- **Question form** — the five fields through `TextField`, with the label above the field and the validation message under it, the correct answer chosen through four quiet letter controls that announce the selection, the choice written out as “Correcta: B”, and the submit through `AppButton`.
- **AI generation modal** — the sheet painted with the token surface, an optional multiline description through `TextField` (the quiz name travels as the topic and the quiz difficulty is inherited, so the sheet asks for neither), the count stepper as a named control, the generate action as one `AppButton` with a single icon, a generating state that is a spinning sparkle icon with pulsing "Generando preguntas…" text on the short sheet instead of a skeleton, and the generated questions marking the correct option with the written sign “Correcta”.
- **Create and edit** — two surfaces. The quiz data (the name and the difficulty) in a bottom sheet that serves both directions and opens prefilled when editing; and the questions on one screen, shared by the create route and the edit route. The screen carries the questions as rows on a `Surface` with the "Eliminar" action, the "Tocá para editar" hint and the "Editando" sign, the two add actions — "Generar con IA" as the Primary action and "Agregar pregunta" as a Ghost action — the AI sheet and the manual question sheet as siblings, and the save through `AppButton`.
- **Profile** — the identity in the header with the initial in a square-cornered tile, the upcoming features on a `Surface`, and the sign-out through `AppButton` in its danger variant.
- **Login and register** — the title and the subtitle through `ScreenHeader`, the fields through `TextField` and the shared password field, the API failure through the shared written note, the action through `AppButton`, and the navigation links as underlined written text.
- **Forgot password and reset password** — the same form shape, plus the token validation as a written readout and the invalid token as an `EmptyState` that names the reason and offers a new link.
- **Email status screens** — the reset-password-sent, the reset-password-success and the verify-email screens as empty states on the canvas, with the address emphasized in the primary text tier, the resend outcome as a written note, and the actions through `AppButton`.

**Nothing is left on the frozen palette.** The migration is complete: every screen runs on the semantic roles and the shared primitives, and the frozen palette has been deleted.

## Do's and Don'ts

### Do:

- **Do** spend the amber accent on live-round state only.
- **Do** separate surfaces with a lightness step before reaching for a border.
- **Do** write the outcome out — "Correcta", "Incorrecta", "Últimos 0:04 de 0:20".
- **Do** read safe areas from the platform insets.
- **Do** keep interactive targets at 44px or taller.
- **Do** let one element dominate each screen and make the rest quieter.

### Don't:

- **Don't** build a screen out of identical icon-plus-title cards. Nested cards are always wrong.
- **Don't** use emoji as iconography, or a generic glyph in a tinted square. The one exception is the difficulty selector, where an emoji sits beside the written label (😌 Fácil, 🤔 Media, 🔥 Difícil) as a hidden-from-assistive-tech accent; the word still carries the meaning.
- **Don't** put a colored hero slab at the top of a screen.
- **Don't** use gradients, glass, blur, or resting shadows.
- **Don't** color options before there is an outcome to report.
- **Don't** show invented progress. A real zero prints as zero.
- **Don't** offer a button that does nothing. A read-only view uses the read-only variant of the primitive.
- **Don't** keep a form in the screen body when the user opens it on demand. It belongs in a sheet, and the screen keeps the list.
- **Don't** add a fourth radius or a seventh type size.
