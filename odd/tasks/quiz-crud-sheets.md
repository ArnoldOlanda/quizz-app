# Quiz CRUD — hojas de datos y de pregunta

Repository-relative locator: `odd/tasks/quiz-crud-sheets.md` (this file is the source of truth)

Objective: turn the quiz authoring CRUD into two surfaces — a bottom sheet for the quiz data (name + difficulty) and one screen for the questions — and move the manual question form out of that screen into a bottom sheet that is a sibling of the AI generation sheet, keeping every rule the flow states today.

Branch: `feat/visual-foundation` (tip `7c9d4b8`) · Test runner: Windows `cmd.exe` from `E:\dev\quiz-app` using `pnpm --filter app exec jest --runInBand <path>` (add `--forceExit`: the suite does not exit on its own), `pnpm --filter app lint`, `pnpm --filter app exec tsc --noEmit`.

## Specs

S1 — "para crear un quiz me sale una pantalla donde debo colocar nombre y dificulad, mejor que esta pantalla sea un bottom sheet". Check: the quiz name and the difficulty are collected in a bottom sheet and not in a full screen; the create route no longer renders a "quiz" step screen; the sheet is presented over the library.

S2 — "luego ya en la vista de agregar preguntas podriamos tener asi como el de genera con IA otro bottom sheet para agregar una pregunta manual y no tener esa ui siempre en la pantalla". Check: the questions screen renders the added questions, the two add actions and the save action; the manual question form is not mounted in that screen; it lives in a bottom sheet that is a sibling of the AI sheet and the two are never open at the same time.

S3 — "Crear y editar, simétricos" (user decision). Check: one details sheet serves creating and editing a quiz; editing opens it prefilled with the current name and the current difficulty.

S4 — "Hoja precargada" (user decision). Check: tapping an existing question opens the question sheet prefilled with that question, in edit mode; saving it updates the row in place and closing without saving leaves the row untouched.

S5 — "Se crea al confirmar la hoja" (user decision). Check: the quiz is persisted when the details sheet is confirmed, before the questions screen; the API order is unchanged (quiz first, questions later); the save button stays disabled while there are no questions.

S6 — "The auth flow keeps every rule it states today." Check: the authoring flow keeps every rule it states today — the zod validation messages, the "Agregá al menos una pregunta" guard on create, the "El quiz debe tener al menos una pregunta" guard on edit, the "Eliminar" action, the "Tocá para editar" hint, the "Editando" sign, the "Cancelar edición" behavior, the save labels, the delete confirmation, the header and the count subtitle.

S7 — "THESIS: The quiz app is a live competition desk, not a dashboard". Check: the sheets and the screen carry no hero slab, no pill badge, no emoji, no gradient and no resting shadow; every color, spacing, radius and type value comes from `@/constants/design-system`; the sheet chrome (surface, hairline top edge, handle, header, backdrop) is one shared primitive, not a copy per sheet.

S8 — "Do spend the amber accent on live-round state only." Check: no amber in the authoring surfaces.

S9 — "Meaning never depends on color alone — every state is written out." and "Interactive elements require accessible names and roles." Check: every control in the sheets and in the screen keeps an accessible name and a role and meets the minimum target size; the API failure is a written message.

S10 — "Safe areas are read from the platform insets, never hardcoded." Check: the sheet reserves the bottom inset and the screen reserves the platform insets; no hardcoded padding.

S11 — The quiz picker keeps its empty state. Check: the empty state of the quiz picker still offers creating a quiz, and that path opens the same details sheet.

A1 — the details sheet owns the name field, the difficulty control and the two mutations (`createQuiz`, `updateQuiz`); it validates with `createQuizSchema` and writes the API failure with the shared `StatusNote`.

A2 — the question sheet wraps the existing `QuestionForm` without changing its props (`onAdd`, `onUpdate`, `initialData`); the form's own action is the sheet's action.

A3 — the questions screen is one shared component behind the create route and the edit route; the route only supplies the quiz id and the mode.

A4 — the details sheet is presented from a single host so the library and the quiz picker open the same sheet; the picker dismisses before the sheet is presented.

## Tasks

T1 [done] S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, A1, A2, A3, A4 — inline — feature document, Engram mirror and visible task list; commit: `3fe5ae2`.
T2 [done] S7, S9 — inline — shared sheet chrome primitive (`SheetHeader`, the backdrop, the sheet surface and handle styles) with its unit tests; commit: `cbcb087`.
T3 [done] S1, S3, S5, S6, S9, A1, A4 — delegated — details sheet (name + difficulty, create and edit), its store and its host, with focused tests; commit: `0c81b63`; evidence: RED (module absent), GREEN 17 tests, tsc and lint clean in the touched files.
T4 [done] S2, S4, S6, S7, S9, A2 — delegated — question sheet wrapping the existing `QuestionForm`, with focused tests; commit: `0b33730`; evidence: RED (module absent, then 12 behavioral failures), GREEN 20 tests.
T5 [done] S2, S5, S6, S8, S9, S10, A3 — delegated — the shared questions screen behind the two routes, with focused tests; commit: `f03bdf3`; evidence: RED (module absent, then 6 behavioral failures), GREEN 34 tests.
T6 [done] S6, S10, A3 — delegated — the create and the edit routes, and their rewritten suites; commit: `1fc36c2`; evidence: RED 6 + 6 failures against the old wizard, GREEN 12 tests.
T7 [done] S1, S11 — inline — the library tab and the quiz picker open the details sheet, and the group layout mounts it; commit: `58ebd51`; evidence: the library suite rewritten to the store contract, 16 tests green.
T8 [done] S6, S7, S8, S9, S10 — inline — seam checks, browser verification, `app/DESIGN.md` update and the phase close; commits: `fd1897f` (the two defects the browser check found), `9ada81e` (the design system), and the phase close.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | `3fe5ae2` | Feature document, Engram mirror, task list. |
| 2 | `cbcb087` | Shared sheet chrome primitive. |
| 3 | `0c81b63` | Details sheet, its store and its host. |
| 4 | `0b33730` | Question sheet. |
| 5 | `f03bdf3` | Shared questions screen. |
| 6 | `58ebd51`, `1fc36c2` | The triggers and the two routes. |
| 7 | `fd1897f`, `9ada81e` | The two defects the browser check found, and the design system. |
| 8 | `494d827` | Post-close fix: the keyboard gives the sheets its room on Android. |

## Log

L1 — 2026-11-01: "listo ahora vamos por un refactor de UX en el crud de quizzes, para crear un quiz me sale una pantalla donde debo colocar nombre y dificulad, mejor que esta pantalla sea un bottom sheet, de igual manera luego ya en la vista de agregar preguntas podriamos tener  asi como el de genera con IA otro bottom sheet para agregar una pregunta manual y no tener esa ui siempre en la pantalla."

L2 — 2026-11-01: Scope decision. The user selected "Crear y editar, simétricos": the refactor reaches the edit flow too, and one details sheet serves both, prefilled when editing.

L3 — 2026-11-01: Scope decision. The user selected "Hoja precargada": editing an existing question opens the question sheet prefilled instead of unfolding the form inside the screen.

L4 — 2026-11-01: Scope decision. The user selected "Se crea al confirmar la hoja": the quiz is persisted when the details sheet is confirmed, which keeps the current API order and the current behavior of a quiz saved without questions.

L5 — 2026-11-01: Phase state confirmed from Engram and from the repository: branch `feat/visual-foundation` at `7c9d4b8`, the "Mesa de ronda" visual refactor closed, no pending task. The 130 modified `api/` files remain pre-existing end-of-line-only noise and stay unstaged.

L6 — 2026-11-01: The authoring flow is a two-step wizard inside one screen: the "quiz" step (name + difficulty) and the "questions" step (added questions, the inline `QuestionForm`, the AI sheet and the save action). The refactor makes the two steps two surfaces: the first step becomes a sheet, the second step keeps the screen and loses the inline form.

L7 — 2026-11-01: The sheet chrome exists twice in the repository today — `AiGenerateModal` and `QuizPickerModal` each carry their own backdrop, surface, handle and header. The phase extracts that chrome into one shared primitive so the two new sheets do not add a third dialect.

L8 — 2026-11-01: The quiz picker opens from Home and offers creating a quiz from its empty state. The sheet is presented from one host, so the picker dismisses itself before the sheet is presented; the two modals are never stacked.

L9 — 2026-11-01: The question sheet carries five fields and the answer control, so its body scrolls and the sheet keeps the AI sheet's gesture treatment (`enableContentPanningGesture={false}` plus a gesture-handler `ScrollView`) to avoid the Android pan conflict (gorhom#1801).

L10 — 2026-11-01: The task list changed: the questions screen and the two routes are two units (T5 and T6), not one, so each writer carries a bounded unit.

L11 — 2026-11-01: The "Cancelar edición" affordance moves into the sheet. The behavior survives — dismissing the sheet abandons the edit and leaves the row untouched — but the ghost button that used to sit in the screen body is gone, because the edit is transient again: the row carries the "Editando" sign while its sheet is open.

L12 — 2026-11-01: The browser check found the details sheet's action outside the sheet: the content was stretched to a percentage height and grew past the frame, so the "Crear quiz" action fell under the viewport. The sheet now hugs its content, and a test pins that the content carries no stretched height.

L13 — 2026-11-01: The browser check found the quiz picker's create path dead: the sheet keeps the dismiss handler it was presented with, so the handler read a stale "pending" flag and never opened the details sheet. The flag lives in a ref now, and a new suite pins the path.

L14 — 2026-11-01: The browser check walked the whole flow: the library header action, the library empty state and the picker empty state open the same details sheet; the sheet creates the quiz and the questions screen receives its id; the manual question sheet appends the question; the edit flow prefills the sheet with the quiz and the question sheet with the question; the save returns to the library with the new name.

L15 — 2026-11-01: The web preview clips the bottom of a sheet whose content is taller than the sheet's frame. The shipped AI generation modal shows the same artifact in its results view, so it is a pre-existing property of the app's sheets on the web preview, not a defect of this phase. On the device the sheet's body scrolls, which is the pattern the AI modal already uses. The details sheet does not have it: it hugs its content.

L16 — 2026-11-01: Phase closed. The authoring CRUD is two surfaces: the details sheet for the quiz data and one screen for the questions, with the manual question form in a sheet beside the AI sheet. Every rule the flow stated is kept, the seam checks are green and the browser walk covers every path.

L17 — 2026-11-01: Post-close fix from the device: on Android the keyboard covered the sheets instead of pushing them up. The first attempt wrapped the sheets in a `KeyboardAvoidingView`, which does not work inside a sheet: the view computes the overlap from its own frame, and a sheet's frame is relative to the sheet, not to the screen. The fix follows gorhom's own documentation: the sheet's keyboard animation waits for the focused input, so the field inside a sheet reports its focus to the sheet (the report copied from `BottomSheetTextInput`), and every sheet declares its `keyboardBehavior`: `interactive` for the two short sheets, which move up with the keyboard, and `extend` for the tall question sheet, whose content area shrinks by the height of the keyboard.

L18 — 2026-11-01: The field inside a sheet renders the sheet's own text input, `BottomSheetTextInput`, which is the component the library documents for the keyboard: it reports the focus to the sheet, and the sheet's keyboard animation waits for that report before it moves. The plain input stays everywhere else. The web preview opens that sheet below the screen, because the sheet's own input measures the content differently there; the target of this phase is Android.

L19 — 2026-11-01: Adjustments from the device: the AI sheet opens at 50% and the details sheet at 40%, the details sheet takes the content pan gesture back (it carries no scrollable, so dragging it closes it), and the difficulty control reserves a margin under itself. The suites that pin the sheet mechanics were updated: the AI sheet's detent is 50% and the details sheet's detent, its pan gesture and its keyboard behavior are pinned.
