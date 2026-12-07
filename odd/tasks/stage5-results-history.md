# Stage 5 — results, scores and personal history

Repository-relative locator: `odd/tasks/stage5-results-history.md`

Objective: close stage 5 of the 8-stage plan: correct per-player statistics, give each user a private history of games, and show both in the app. Branch: `feat/stage5-results-history`.

## Specs

S1. "dale" / "SI" to the plan proposal: stage 5 is delivered in three slices — S1 API, S2 profile statistics, S3 history screen.

S2. Plan item 1: "`getPlayerStatistics` calcula mal `averageScore`. Asume 1000 puntos por acierto e ignora el bonus de velocidad. Ahora que `pointsEarned` está persistido, hay que usarlo." Check: `averageScore` is the average of the persisted `pointsEarned` per game.

S3. Plan item 2: "propongo que el historial sea `GET /answers/me/...`, tomando el usuario del JWT." Check: `GET /answers/me/statistics` and `GET /answers/me/games` (paginated) read the user from the JWT, never from a path parameter.

S4. Recommendation accepted: "Yo dejaría solo como `me/...`" — the `player/:playerId` and `player/:playerId/statistics` endpoints are removed (the app does not use them).

S5. Recommendation accepted: "exigiría auth y que el usuario haya participado" — `GET /answers/game/:gameId/results` (and the other `game/:gameId` reads) require auth and a user who took part in that game; anyone else gets 403.

S6. Plan item 3: a history entry carries quiz, date, rank, points and correct answers of the game. Check: each entry of `me/games` has `gameId`, `quizName`, `endedAt`, `rank`, `totalPlayers`, `points`, `correctAnswers`, `totalQuestions`.

S7. Frontend: statistics card in the profile (games, accuracy, average score, average time) and a personal history screen that opens the results of a game.

## Tasks

- [x] T1 (S2, S3, S4, S5, S6) API: statistics fix, `me/statistics`, `me/games`, access control — inline
- [x] T2 (S7) App: answer service hooks + statistics card in profile — inline
- [x] T3 (S7) App: history screen + open a game's results — inline

## Log

L1. que hicimos ultimo? arranqeumos con la etapa 5 que propusiste
L2. dale
L3. SI
L4. (verifier finding, parent decision) `GET /answers/game/:gameId` and `GET /answers/game/:gameId/player/:playerId` returned raw `User` entities, including the `password` hash and email, and were public before this stage. The app does not call them, so they are removed (extends S4). Native review for T1 was declined for this candidate; an independent `gentle-ai-verify` ran instead and found no blocking defect.
L5. Slice boundary: T1 (API) is commits b325eac + 2c4f710; T2 (profile statistics) is 9d8be7d; T3 (history screens, profile entry) is the last commit. Each is its own reviewable slice.
