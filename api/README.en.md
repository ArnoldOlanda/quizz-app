<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# Quiz App API — Real-Time Multiplayer Trivia Game System

Complete REST API with WebSockets for real-time multiplayer trivia games. Includes JWT authentication, user management, quiz creation, game rooms, and live scoring system. Built with NestJS, TypeScript, TypeORM, PostgreSQL, and Socket.IO.

## 📋 Table of Contents

- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation and Setup](#-installation-and-setup)
- [Environment Variables](#-environment-variables)
- [Available Commands](#-available-commands)
- [API Endpoints](#-api-endpoints)
- [WebSocket Events](#-websocket-events)
- [Game Flow](#-game-flow)
- [Permission System](#-permission-system)
- [Swagger Documentation](#-swagger-documentation)
- [Testing](#-testing)
- [Docker Compose](#-docker-compose)
- [Troubleshooting](#-troubleshooting)

## ✨ Key Features

### 🎮 Real-Time Game System
- ✅ **Multiplayer game rooms** with unique 8-character codes
- ✅ **WebSocket Gateway** for real-time communication
- ✅ **Player management** with dynamic join/leave
- ✅ **Live scoring system** based on correct answers and response time
- ✅ **Automatic reconnection** for disconnected players
- ✅ **Real-time leaderboard** during and at the end of games
- ✅ **Complete game flow** from room creation to final results

### 📝 Quiz Management
- ✅ **Complete CRUD for quizzes** with soft delete
- ✅ **Quiz categories** for organization
- ✅ **Difficulty levels** (Easy, Medium, Hard)
- ✅ **Question management** with multiple-choice answers (A, B, C, D)
- ✅ **User-quiz association** for creator tracking
- ✅ **Automatic answer validation**

### 🔐 Authentication and Security
- ✅ **JWT Authentication** with access tokens and refresh tokens
- ✅ **Refresh tokens** stored in httpOnly cookies
- ✅ **Google OAuth 2.0** for social login
- ✅ **Rate limiting** with Throttler (brute force attack protection)
- ✅ **Data validation** with class-validator and class-transformer
- ✅ **CORS** configured for development and production

### 👥 User Management
- ✅ **User registration** with email verification
- ✅ **Email verification** via unique tokens
- ✅ **Password recovery** with temporary email tokens
- ✅ **Password change** for authenticated users
- ✅ **Complete CRUD** for users with pagination
- ✅ **Soft delete** for removed users
- ✅ **Granular role and permission system**

### 📊 Tracking and Analytics
- ✅ **Answer history** per player and game
- ✅ **Response time tracking** for scoring
- ✅ **Game statistics** (correct/incorrect answers)
- ✅ **Game history** per room

### 📧 Communications
- ✅ **Email sending** with Handlebars templates
- ✅ **Email queue** with BullMQ and Redis for async processing
- ✅ **Email templates** for verification, password recovery, etc.

## 🛠 Tech Stack

### Core
- **NestJS** v11 - Progressive backend framework
- **TypeScript** v5.7 - Static typing
- **TypeORM** v0.3 - ORM for PostgreSQL
- **PostgreSQL** - Relational database
- **Socket.IO** v4.8 - WebSockets for real-time communication

### Authentication and Security
- **Passport JWT** - Authentication strategy
- **Passport Google OAuth 2.0** - Social login
- **bcrypt** - Password hashing
- **@nestjs/throttler** - Rate limiting

### Communications
- **@nestjs-modules/mailer** - Email sending
- **Handlebars** - Email template engine
- **BullMQ** - Job queue with Redis
- **Redis** - Caching and queues

### Documentation and Validation
- **@nestjs/swagger** - OpenAPI documentation
- **class-validator** - DTO validation
- **class-transformer** - Object transformation

### Testing
- **Jest** v30 - Testing framework
- **Supertest** - HTTP endpoint testing
- **ts-jest** - TypeScript support for Jest

## 📁 Project Structure

```
src/
├── auth/                          # Authentication module
│   ├── controllers/               # Auth, roles, and permissions controllers
│   ├── decorators/                # Custom decorators
│   ├── dto/                       # Data Transfer Objects
│   ├── entities/                  # Database entities
│   ├── enums/                     # Enumerations
│   ├── guard/                     # Authorization guards
│   ├── services/                  # Business services
│   └── strategies/                # Passport strategies
├── users/                         # Users module
│   ├── dto/                       # User DTOs
│   ├── entities/                  # User entity
│   ├── users.controller.ts        # User CRUD
│   └── users.service.ts           # User logic
├── quiz/                          # Quizzes module
│   ├── dto/                       # Quiz and category DTOs
│   ├── entities/                  # Quiz and QuizCategory entities
│   ├── enums/                     # Difficulty enumeration
│   ├── quiz.controller.ts         # Quiz CRUD
│   ├── quiz.service.ts            # Quiz logic
│   ├── quizCategory.controller.ts # Category CRUD
│   └── quizCategory.service.ts    # Category logic
├── question/                      # Questions module
│   ├── dto/                       # Question DTOs
│   ├── entities/                  # Question entity
│   ├── enums/                     # Answer enumeration (A,B,C,D)
│   ├── question.controller.ts     # Question CRUD
│   └── question.service.ts        # Question logic
├── room/                          # Rooms module
│   ├── dto/                       # Room DTOs
│   ├── entities/                  # Room entity
│   ├── enums/                     # Room statuses
│   ├── room.controller.ts         # Room REST API
│   ├── room.gateway.ts            # Room WebSocket Gateway
│   └── room.service.ts            # Room logic
├── game/                          # Game module
│   ├── dto/                       # Game DTOs
│   ├── entities/                  # Game entity
│   ├── game.gateway.ts            # Game WebSocket Gateway
│   └── game.service.ts            # Game logic
├── answer/                        # Answers module
│   ├── dto/                       # Answer DTOs
│   ├── entities/                  # Answer entity
│   ├── answer.controller.ts       # Answer API
│   └── answer.service.ts          # Answer logic
├── queue/                         # Queue module
│   └── email.processor.ts         # Email processor
├── config/                        # Configuration
│   ├── dataSource.ts              # TypeORM configuration
│   ├── cors.ts                    # CORS configuration
│   └── env.validation.ts          # Environment variable validation
├── mails/                         # Email templates
├── interceptors/                  # Global interceptors
├── exceptionFilters/              # Exception filters
├── utils/                         # Utilities
│   └── room-code.helper.ts        # Room code generator
├── app.module.ts                  # Main module
└── main.ts                        # Entry point

test/                              # Tests
├── auth/                          # Authentication tests
├── users/                         # User tests
├── seed-test-data.ts              # Test seed
└── jest-setup.ts                  # Jest configuration
```

## 🚀 Installation and Setup

### Prerequisites

- Node.js >= 20
- PostgreSQL >= 17
- Redis >= 7
- pnpm (recommended) or npm

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd quiz-app/api
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Configure environment variables**
```bash
cp .env.example .env.dev
```

Edit the `.env.dev` file with your configurations (see [Environment Variables](#-environment-variables) section). The API loads `.env.<NODE_ENV>` and falls back to `.env.dev` when `NODE_ENV` is not set.

4. **Start services with Docker (optional)**
```bash
docker-compose up -d
```

5. **Run migrations (if applicable)**
```bash
pnpm run migration:run
```

6. **Start the server**
```bash
pnpm run start:dev
```

The server will be available at `http://localhost:3000` (or the port configured in `.env.dev`)

## 🔐 Environment Variables

Create the `.env.dev` file in the `api/` folder with the following variables:

```bash
# Server
PORT=3000

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=quiz_app_db

# JWT Secrets
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
REFRESH_TOKEN_SECRET=your_super_secret_refresh_token_key_change_this

# Frontend URL (for OAuth redirects)
FRONTEND_URL=http://localhost:3000

# Deep link base for emails (activation / password reset)
APP_LINK_BASE=com.arnoldolanda.quizzapp://
# optional; comma-separated origins allowed in production
CORS_ORIGINS=https://app.example.com

# Email Configuration (example with Mailtrap)
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USER=your_mailtrap_user
MAIL_PASS=your_mailtrap_password

# Rate Limiting
THROTTLE_TTL=60000        # Time in ms (60 seconds)
THROTTLE_LIMIT=10         # Number of allowed requests

# Redis (for BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback
```

## 📝 Available Commands

### Development
```bash
pnpm run start          # Start in production mode
pnpm run start:dev      # Start in development mode (watch mode)
pnpm run start:debug    # Start in debug mode
pnpm run build          # Build the project
```

### Linting and Formatting
```bash
pnpm run lint           # Run ESLint
pnpm run format         # Format code with Prettier
```

### Migrations
```bash
pnpm run migration:generate   # Generate migration
pnpm run migration:run        # Run migrations
pnpm run migration:rollback   # Rollback last migration
```

### Testing
```bash
pnpm run test           # Run unit tests
pnpm run test:watch     # Run tests in watch mode
pnpm run test:cov       # Run tests with coverage
pnpm run test:e2e       # Run end-to-end tests
pnpm run test:debug     # Run tests in debug mode
```

### Docker Compose (Testing)
```bash
pnpm run test:db-up     # Start test database
pnpm run test:db-down   # Stop test database
```

## 🌐 API Endpoints

The API is available at `http://localhost:3000/api/v1`

### Authentication (`/auth`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| POST | `/auth/register` | Register new user | No |
| POST | `/auth/login` | Login | No |
| POST | `/auth/refresh-token` | Refresh access token | No |
| GET | `/auth/google` | Start Google login | No |
| GET | `/auth/google/callback` | Google OAuth callback | No |
| PATCH | `/auth/activate?token=xxx` | Activate account via email | No |
| GET | `/auth/resend-email-verification?email=xxx` | Resend verification email | No |
| POST | `/auth/forgot-password` | Request password reset | No |
| GET | `/auth/validate-reset-token/:token` | Validate reset token | No |
| POST | `/auth/reset-password` | Reset password | No |
| PATCH | `/auth/change-password` | Change password | Yes (JWT) |

### Users (`/users`)

| Method | Endpoint | Description | Required Permissions |
|--------|----------|-------------|---------------------|
| GET | `/users` | List users (paginated) | `READ_USER` |
| GET | `/users/:id` | Get user by ID | `READ_USER` |
| POST | `/users` | Create user | `CREATE_USER` |
| PATCH | `/users/:id` | Update user | `UPDATE_USER` |
| DELETE | `/users/:id` | Delete user (soft delete) | `DELETE_USER` |
| POST | `/users/:id/roles` | Assign role to user | `UPDATE_USER` |
| DELETE | `/users/:id/roles` | Remove role from user | `UPDATE_USER` |

### Quizzes (`/quiz`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| GET | `/quiz` | List all quizzes | Yes |
| GET | `/quiz/:id` | Get quiz by ID | Yes |
| POST | `/quiz` | Create new quiz | Yes |
| PATCH | `/quiz/:id` | Update quiz | Yes |
| DELETE | `/quiz/:id` | Delete quiz (soft delete) | Yes |

### Quiz Categories (`/quiz-category`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| GET | `/quiz-category` | List all categories | Yes |
| GET | `/quiz-category/:id` | Get category by ID | Yes |
| POST | `/quiz-category` | Create new category | Yes |
| PATCH | `/quiz-category/:id` | Update category | Yes |
| DELETE | `/quiz-category/:id` | Delete category | Yes |

### Questions (`/question`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| GET | `/question` | List all questions | Yes |
| GET | `/question/:id` | Get question by ID | Yes |
| POST | `/question` | Create new question | Yes |
| PATCH | `/question/:id` | Update question | Yes |
| DELETE | `/question/:id` | Delete question | Yes |

### Rooms (`/room`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| GET | `/room` | List all rooms | Yes |
| GET | `/room/:id` | Get room by ID | Yes |
| POST | `/room` | Create new room | Yes |
| GET | `/room/code/:code` | Get room by code | Yes |

### Answers (`/answer`)

| Method | Endpoint | Description | Authentication |
|--------|----------|-------------|----------------|
| GET | `/answer/game/:gameId` | Get answers by game | Yes |
| GET | `/answer/player/:playerId` | Get answers by player | Yes |

## 🔌 WebSocket Events

The application uses Socket.IO for real-time communication. Connect to `ws://localhost:3000`

### Room Events

#### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join-room` | `{ roomCode: string, playerId: string }` | Join a room |
| `leave-room` | `{ roomCode: string, playerId: string }` | Leave a room |
| `select-quiz` | `{ roomCode: string, quizId: string }` | Select quiz (host only) |
| `close-room` | `{ roomCode: string, hostId: string }` | Close room (host only) |

#### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `player-joined` | `{ player: User, totalPlayers: number, players: User[] }` | Player joined |
| `player-left` | `{ playerId: string, totalPlayers: number, players: User[] }` | Player left |
| `player-disconnected` | `{ playerId: string, message: string }` | Player disconnected |
| `quiz-selected` | `{ quiz: Quiz, game: { id: string } }` | Quiz selected |
| `room-closed` | `{ roomCode: string, reason: string, message: string }` | Room closed |

### Game Events

#### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `start-game` | `gameId: string` | Start game (host only) |
| `submit-answer` | `{ gameId: string, playerId: string, questionId: string, answer: 'A'\|'B'\|'C'\|'D' }` | Submit answer |
| `reconnect-game` | `{ gameId: string, playerId: string }` | Reconnect to game |

#### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `game-started` | `{ gameId: string, totalQuestions: number }` | Game started |
| `question-start` | `{ questionIndex: number, question: Question, timeLimit: number }` | New question |
| `answer-submitted` | `{ playerId: string, playerName: string }` | Answer received |
| `question-end` | `{ correctAnswer: string, leaderboard: Player[], questionStats: Stats }` | Question ended |
| `game-end` | `{ finalLeaderboard: Player[], gameStats: Stats }` | Game ended |

## 🎮 Game Flow

### 1. Room Creation
```typescript
// Host creates a room
POST /api/v1/room
Response: { id: "uuid", roomCode: "ABCD1234", status: "waiting", ... }
```

### 2. Join Room
```typescript
// Players connect via WebSocket
socket.emit('join-room', { 
  roomCode: "ABCD1234", 
  playerId: "user-uuid" 
});

// Everyone receives notification
socket.on('player-joined', (data) => {
  console.log(`${data.player.name} joined. Total: ${data.totalPlayers}`);
});
```

### 3. Quiz Selection
```typescript
// Host selects a quiz
socket.emit('select-quiz', { 
  roomCode: "ABCD1234", 
  quizId: "quiz-uuid" 
});

// Everyone receives the selected quiz
socket.on('quiz-selected', (data) => {
  console.log(`Quiz: ${data.quiz.name}, ${data.quiz.totalQuestions} questions`);
});
```

### 4. Game Start
```typescript
// Host starts the game
socket.emit('start-game', gameId);

// Everyone receives confirmation
socket.on('game-started', (data) => {
  console.log(`Game started! ${data.totalQuestions} questions`);
});

// First question is sent automatically
socket.on('question-start', (data) => {
  console.log(`Question ${data.questionIndex + 1}: ${data.question.text}`);
  console.log(`Time limit: ${data.timeLimit}ms`);
});
```

### 5. Answer Questions
```typescript
// Player submits answer
socket.emit('submit-answer', {
  gameId: "game-uuid",
  playerId: "user-uuid",
  questionId: "question-uuid",
  answer: "A"
});

// Everyone sees who answered
socket.on('answer-submitted', (data) => {
  console.log(`${data.playerName} answered!`);
});
```

### 6. Question Results
```typescript
// After time limit
socket.on('question-end', (data) => {
  console.log(`Correct answer: ${data.correctAnswer}`);
  console.log('Leaderboard:', data.leaderboard);
  // [{ playerId, playerName, score, correctAnswers, avgResponseTime }]
});

// Next question is sent automatically
```

### 7. Game End
```typescript
// After last question
socket.on('game-end', (data) => {
  console.log('Game over!');
  console.log('Winner:', data.finalLeaderboard[0]);
  console.log('Statistics:', data.gameStats);
});
```

## 🔒 Permission System

The project implements a granular permission-based access control system (RBAC - Role-Based Access Control).

### Available Permissions

```typescript
enum Permission {
  // Users
  MANAGE_USER = 'manage:user',
  CREATE_USER = 'create:user',
  READ_USER = 'read:user',
  UPDATE_USER = 'update:user',
  DELETE_USER = 'delete:user',

  // Roles
  MANAGE_ROLE = 'manage:role',
  CREATE_ROLE = 'create:role',
  READ_ROLE = 'read:role',
  UPDATE_ROLE = 'update:role',
  DELETE_ROLE = 'delete:role',

  // Permissions
  MANAGE_PERMISSION = 'manage:permission',
  CREATE_PERMISSION = 'create:permission',
  READ_PERMISSION = 'read:permission',
  UPDATE_PERMISSION = 'update:permission',
  DELETE_PERMISSION = 'delete:permission',
}
```

### Using the `@Auth()` Decorator

```typescript
// Requires JWT authentication and specific permission
@Auth({ permissions: [Permission.CREATE_USER] })
@Post()
create(@Body() createUserDto: CreateUserDto) {
  return this.usersService.create(createUserDto);
}
```

## 📚 Swagger Documentation

The API includes interactive documentation automatically generated with Swagger/OpenAPI.

### Access Swagger UI

Once the server is running, access:

```
http://localhost:3000/api/v1/docs
```

### Using Authentication in Swagger

1. Login at `/auth/login` to get the token
2. Copy the `access_token` from the response
3. Click the "Authorize" button (🔒) at the top
4. Enter: `Bearer <your_token>`
5. Now you can test protected endpoints

## 🧪 Testing

The project includes comprehensive unit and integration tests.

### Running Tests

```bash
# Unit tests
pnpm run test

# Tests in watch mode
pnpm run test:watch

# Tests with coverage
pnpm run test:cov

# E2E tests
pnpm run test:e2e
```

## 🐳 Docker Compose

The project includes complete Docker configuration for development and production.

### Included Services (docker-compose.yml)

- **postgres**: PostgreSQL 17 on port `5432`
- **redis**: Redis 7 on port `6379`
- **app**: NestJS application on port `3000`

### Docker Deployment

```bash
# Build images and start services
docker-compose up -d

# View logs
docker-compose logs -f app

# Run migrations
docker-compose exec app pnpm migration:run

# Stop services
docker-compose down
```

## 🔧 Troubleshooting

### Error: `ECONNREFUSED ::1:6379`

**Cause**: Redis is not running

**Solution**:
```bash
# Option 1: Start Redis with Docker
docker run -d -p 6379:6379 redis:7-alpine

# Option 2: Use docker-compose
docker-compose up -d redis
```

### Error: `relation "users" does not exist`

**Cause**: Tables haven't been created in the database

**Solution**:
```bash
# Run migrations
pnpm run migration:run

# Or enable auto-sync (development only)
# In dataSource.ts: synchronize: true
```

### WebSocket not connecting

**Cause**: CORS or Socket.IO configuration

**Solution**:
1. Verify that the frontend is in the allowed origins list in `main.ts`
2. Make sure the port is correct
3. Check CORS configuration in `src/config/cors.ts`

## 📄 License

This project is distributed under the [MIT](../LICENSE) license.

## 👥 Author

**Artidev**

---

For more information, see the [Spanish documentation](./README.md).

## Initial seed

The seed is no longer an HTTP route. Run it as a command on the server; it creates the roles, the permissions and the first admin from your own credentials (there is no default password):

```bash
read -rsp 'Admin password: ' SEED_ADMIN_PASSWORD && export SEED_ADMIN_PASSWORD
SEED_ADMIN_EMAIL=you@example.com pnpm seed
# in Docker: docker compose exec -e SEED_ADMIN_EMAIL -e SEED_ADMIN_PASSWORD app pnpm seed
```

Read the password with `read -s` (as above) or from an environment file, so it does not end up in shell history or the process list.

If the database already has the `admin` role, it does nothing (and does not require the variables). **Note:** a database seeded through the old `POST /seed` route keeps an `admin@gmail.com` admin with the password `password`. The command does not rotate it: change that password or delete that user by hand.
