# WebSocket authentication and host/player identity

Close the websocket holes found in the deploy review (see `http-auth-ownership.md` L3). Branch: `feat/ws-auth`.

## Specs

- S1. A socket connection to `RoomGateway` and `GameGateway` is authenticated. The client already sends `socket.handshake.auth.token` (`app/lib/socket.ts`). The server verifies it as an access token with `JwtService` and the JWT secret, loads the active user the same way `JwtStrategy.validate` does (`isActive: true`), and stores it on `socket.data.user`. A missing, invalid, expired or inactive-user token makes the connection be rejected and disconnected before any event is handled.
- S2. Identity never comes from the payload. `join-room`, `leave-room`, `close-room`, `submit-answer` and `reconnect-to-game` use `socket.data.user.id` instead of `userId`, `playerId` or `hostId` sent by the client. Those fields are removed from the payload DTOs (the app's `ValidationPipe` rejects unknown keys; keep DTOs and the app consistent).
- S3. Host-only events: `close-room`, `select-quiz`, `create-game` and `start-game` are accepted only when `socket.data.user.id` is the host of the room (for `start-game`/`create-game`, the host of the room that owns the game). Anyone else gets an error event/ack and no state change. Use the existing error-emission style of each gateway; do not invent a new protocol.
- S4. `submit-answer` and `reconnect-to-game` act only on the caller's own player in that game; a player cannot answer or reconnect as another player.
- S5. Existing live-game behavior (rounds, scoring, reconnect, room events and payload shapes the app consumes) is unchanged for a legitimate client.
- S6. The app stops sending the removed fields: `app/app/(app)/(tabs)/index.tsx` (`join-room`), `app/app/(app)/game/play.tsx` (`submit-answer`), `app/app/(app)/room/lobby.tsx` (`leave-room`, `close-room`). App tests are updated, not weakened.
- S7. Tests: auth rejection cases (no token, bad token), identity-from-socket cases, host-only cases (non-host rejected, host accepted), player-own-identity cases. Existing assertions are not weakened.
- S8. Authentication happens in a socket.io middleware (`server.use`) registered once per server from the gateways' `afterInit`, so a socket is only connected after its token was verified and `socket.data.user` is set before any event can arrive. A rejected token makes the client's connection fail with an `Unauthorized` error (no connected-then-disconnected window). The per-gateway `handleConnection` authentication is removed. Registering the middleware twice on the same server must not authenticate twice.
- S9. `AnswerGateway` (`api/src/answer/answer.gateway.ts`) is removed: it is unauthenticated, trusts payload ids, and the app uses none of its events (`createAnswer`, `findAllAnswer`, `findOneAnswer`, `updateAnswer`, `removeAnswer`). `AnswerService` and the HTTP `AnswerController` stay.

## Tasks

- T1 (S1): socket authentication (verification helper + connection handling for both gateways). Route: writer. Commit: pending
- T2 (S2, S3, S4, S5, S7): identity from socket and host/player checks in both gateways, DTO cleanup, tests. Route: writer. Commit: pending
- T4 (S8): move socket authentication to a once-per-server middleware. Route: writer. Commit: pending
- T5 (S9): remove `AnswerGateway` and its provider entry, with a test that the module no longer registers it. Route: writer. Commit: pending
- T3 (S6): app stops sending removed fields. Route: inline after T1-T2. Commit: pending

## Log

- L1 (user, verbatim): "dale" — approving "seguir con los websockets, porque es el mayor hueco que queda".
- L2 (context): HTTP auth/ownership shipped in `f6b90ab`/`3111394`; seed CLI in `8df3aa2`. The gateways still trust `hostId`, `userId` and `playerId` from event payloads and nothing authenticates the connection.
- L3 (verifier + native review findings): connecting then authenticating asynchronously leaves a window where a legitimate first event (e.g. join-room right after connect) gets `Unauthorized`; both gateways also authenticated every connection twice. `AnswerGateway` lets any socket create/update/remove answers with ids from the payload (pre-existing hole). Deferred as separate work: re-validating long-lived sockets after expiry/deactivation, and room-gateway `WsException` errors that never settle the app's emit promise.
