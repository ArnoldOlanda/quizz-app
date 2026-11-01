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

T1 [ ] S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, A1, A2, A3, A4 — inline — feature document, Engram mirror and visible task list.
T2 [ ] S7, S9 — inline — shared sheet chrome primitive (`SheetHeader`, the backdrop, the sheet surface and handle styles) with its unit tests.
T3 [ ] S1, S3, S5, S6, S9, A1, A4 — delegated — details sheet (name + difficulty, create and edit), its store and its host, with focused tests.
T4 [ ] S2, S4, S6, S7, S9, A2 — delegated — question sheet wrapping the existing `QuestionForm`, with focused tests.
T5 [ ] S2, S5, S6, S8, S9, S10, A3 — delegated — the shared questions screen and the create and edit routes, with focused tests.
T6 [ ] S1, S11 — inline — the library tab and the quiz picker open the details sheet.
T7 [ ] S6, S7, S8, S9, S10 — inline — seam checks, browser verification, `app/DESIGN.md` update and the phase close.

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
