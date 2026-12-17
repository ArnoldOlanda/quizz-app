# HTTP authentication and ownership (quiz, question, room, category)

Close the unauthenticated HTTP holes found in the Phase 0 deploy review. WebSockets are a separate follow-up (not in this document).

## Specs

- S1. Every route of `QuizController`, `QuestionController`, `RoomController` and `QuizCategoryController` requires a valid JWT (`@Auth()` at class level plus `@ApiBearerAuth()`), matching the pattern of `answer/answer.controller.ts`.
- S2. The owner of a created quiz is the authenticated user (`@User('id')`), never a `userId` from the body. `userId` is removed from `CreateQuizDto`, which also stops `PATCH /quiz/:id` from reassigning the owner.
- S3. `PATCH /quiz/:id` and `DELETE /quiz/:id` succeed only for the quiz owner, or for an admin when the quiz has no owner (`user = null`). Anyone else gets 403 `ForbiddenException`. A quiz with an owner is NOT editable by other admins unless the project already treats admins as superusers (check `Role` enum and `UserRoleGuard`; do not invent new rules).
- S4. `POST /question` succeeds only for the owner of `dto.quizId` (same owner/admin-for-null rule as S3). `PATCH /question/:id` and `DELETE /question/:id` succeed only for the owner of the question's quiz. `quizId` must not be changeable through `UpdateQuestionDto`.
- S5. `POST /room` takes the host from the JWT, never `hostId` from the body (`hostId` removed from `CreateRoomDto`). Any authenticated user may host a room with ANY quiz (no quiz-ownership check on room creation).
- S6. Read routes stay open to any authenticated user: `GET /quiz`, `GET /quiz/:id`, `GET /quiz-category`, `GET /question`, `GET /question/:id`, `GET /room/code/:roomCode`, `GET /room/:id`.
- S7. Quiz category write routes (create, update, delete) are restricted to admins; category reads follow S6.
- S8. The app stops sending `hostId` when creating a room (`app/app/(app)/(tabs)/index.tsx`, `CreateRoomRequest` in `app/types/room.ts`) and does not send `userId` on quiz create; no axios change is needed (it already sends the Bearer token).
- S9. New service arguments are trailing and the owner checks have tests: owner succeeds, non-owner gets 403, null-owner quiz is admin-only, unauthenticated routes are guarded (controller specs modelled on `api/test/answer/answer.controller.spec.ts`). Existing service specs are updated, not weakened.

## Tasks

- T1 (S1, S6, S7): guards on the four controllers plus category admin-only writes. Route: writer. Commit: pending
- T2 (S2, S3): quiz owner from JWT, owner/admin checks on update and remove, DTO cleanup. Route: writer. Commit: pending
- T3 (S4): question owner checks, `quizId` immutable on update. Route: writer. Commit: pending
- T4 (S5): room host from JWT. Route: writer. Commit: pending
- T5 (S8): app stops sending `hostId` / `userId`. Route: inline. Commit: pending

## Log

- L1 (user, verbatim): "dale" — approving the suggested order: commit, then "arreglar la autenticación y la propiedad de quizzes y preguntas, que es lo que más importa. Y por último los links de los mails y el CORS."
- L2 (user decisions): quizzes with `user = null` editable by "Solo admins"; a host may create a room with "cualquier quiz"; scope is "HTTP primero, sockets después".
- L3 (finding): websockets (`room.gateway.ts`, `game.gateway.ts`) do not authenticate the connection and trust `userId`/`playerId`/`hostId` from event payloads; anyone can close another host's room or start a game. Out of scope here, blocks deploy, follow-up.
