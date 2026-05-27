# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2025-12-06

### Added

#### Quiz Game Features
- Complete quiz management system with CRUD operations
- Quiz categories for organizing quizzes
- Question management with multiple-choice answers (A, B, C, D)
- Difficulty levels (Easy, Medium, Hard) for quizzes
- Soft delete functionality for quizzes and questions

#### Real-time Multiplayer Game System
- **WebSocket Gateway** for real-time game communication
- **Room System** with unique 8-character room codes
- **Game Flow Management**:
  - Room creation and player management
  - Quiz selection by host
  - Real-time question delivery
  - Answer submission with time tracking
  - Live leaderboard updates
  - Game completion with final rankings

#### WebSocket Events

**Room Events:**
- `join-room` - Player joins a game room
- `leave-room` - Player leaves a room
- `select-quiz` - Host selects a quiz to play
- `close-room` - Host closes the room
- `player-joined` - Broadcast when a player joins
- `player-left` - Broadcast when a player leaves
- `player-disconnected` - Broadcast on player disconnect
- `quiz-selected` - Broadcast when quiz is selected
- `room-closed` - Broadcast when room is closed

**Game Events:**
- `start-game` - Begin the game session
- `submit-answer` - Player submits an answer
- `reconnect-game` - Player reconnects to ongoing game
- `game-started` - Broadcast game start
- `question-start` - Broadcast new question
- `answer-submitted` - Broadcast player answer
- `question-end` - Broadcast question results
- `game-end` - Broadcast final game results

#### Answer Tracking
- Persistent answer storage with player, question, and game associations
- Answer correctness validation
- Response time tracking for scoring
- Complete answer history per game

#### Room Management
- Room status tracking (waiting, in-progress, completed, finished)
- Host-based room control
- Multi-player support with player tracking
- Automatic room cleanup on disconnect

### Changed
- Updated project name from `nest-rest-base` to `quiz-app`
- Enhanced WebSocket gateway with comprehensive game state management
- Improved real-time event broadcasting for multiplayer experience

### Technical Improvements
- In-memory game state management for active sessions
- Automatic question progression with configurable timers
- Leaderboard calculation based on correct answers and response time
- Player reconnection support for interrupted sessions

---

## [1.0.0] - 2025-11-29

### Added

#### Authentication & Authorization
- JWT authentication with access tokens and refresh tokens
- Refresh tokens stored in httpOnly cookies for enhanced security
- Google OAuth 2.0 integration for social login
- Email verification system with unique tokens
- Password recovery with temporary email tokens
- Password change functionality for authenticated users
- Role-based access control (RBAC) with granular permissions
- Custom decorators for authentication and authorization (`@Auth()`, `@Permissions()`, `@RoleProtected()`)
- Guards for role and permission validation

#### User Management
- Complete CRUD operations for users with pagination
- Soft delete functionality for users
- Role assignment and removal for users
- User activation via email verification

#### Roles & Permissions
- Complete CRUD for roles
- Complete CRUD for permissions
- Permission assignment to roles
- Granular permission system (CREATE, READ, UPDATE, DELETE, MANAGE)

#### Infrastructure
- Docker and Docker Compose configuration
- Multi-stage Dockerfile for optimized production builds
- Automatic database migrations on container startup
- Health check endpoint (`/health`) for monitoring
- Environment variable validation on application startup
- PostgreSQL database integration with TypeORM
- Redis integration for BullMQ job queues

#### Communication
- Email sending with Handlebars templates
- Asynchronous email queue with BullMQ
- Email templates for verification and password recovery

#### Documentation
- Complete Swagger/OpenAPI documentation
- Bilingual README (Spanish and English)
- Docker deployment guides
- Troubleshooting documentation
- Migration guides

#### Code Quality
- Structured logging with NestJS Logger
- TypeScript with strict typing
- ESLint and Prettier configuration
- Input validation with class-validator
- DTO transformations with class-transformer

### Security
- Rate limiting with @nestjs/throttler (protection against brute force attacks)
- Password hashing with bcrypt
- HttpOnly cookies for refresh tokens
- CORS configuration for development and production
- Environment variable validation
- SQL injection protection via TypeORM

### Changed
- Replaced all `console.log` statements with structured NestJS Logger
- Improved error handling with proper logging
- Enhanced Docker configuration for production readiness

### Fixed
- Import paths in entity files (removed absolute paths with `src/`)
- TypeORM migration execution in Docker containers
- Environment variable loading in different environments

## [0.1.0] - 2025-11-27

### Added
- Initial project setup with NestJS
- Basic authentication structure
- Database configuration with TypeORM
- Docker Compose for development

---

[2.0.0]: https://github.com/your-repo/quiz-app/releases/tag/v2.0.0
[1.0.0]: https://github.com/your-repo/quiz-app/releases/tag/v1.0.0
[0.1.0]: https://github.com/your-repo/quiz-app/releases/tag/v0.1.0
