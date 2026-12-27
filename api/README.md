<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# Quiz App API — Sistema de Juegos de Trivia Multijugador en Tiempo Real

API REST completa con WebSockets para juegos de trivia multijugador en tiempo real. Incluye autenticación JWT, gestión de usuarios, creación de quizzes, salas de juego y sistema de puntuación en vivo. Implementada con NestJS, TypeScript, TypeORM, PostgreSQL y Socket.IO.

## 📋 Tabla de Contenidos

- [Características Principales](#-características-principales)
- [Stack Tecnológico](#-stack-tecnológico)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Instalación y Configuración](#-instalación-y-configuración)
- [Variables de Entorno](#-variables-de-entorno)
- [Comandos Disponibles](#-comandos-disponibles)
- [API Endpoints](#-api-endpoints)
- [WebSocket Events](#-websocket-events)
- [Flujo del Juego](#-flujo-del-juego)
- [Sistema de Permisos](#-sistema-de-permisos)
- [Documentación Swagger](#-documentación-swagger)
- [Testing](#-testing)
- [Docker Compose](#-docker-compose)
- [Troubleshooting](#-troubleshooting)

## ✨ Características Principales

### 🎮 Sistema de Juego en Tiempo Real
- ✅ **Salas de juego multijugador** con códigos únicos de 8 caracteres
- ✅ **WebSocket Gateway** para comunicación en tiempo real
- ✅ **Gestión de jugadores** con join/leave dinámico
- ✅ **Sistema de puntuación en vivo** basado en respuestas correctas y tiempo
- ✅ **Reconexión automática** para jugadores desconectados
- ✅ **Leaderboard en tiempo real** durante y al final del juego
- ✅ **Flujo de juego completo** desde creación de sala hasta resultados finales

### 📝 Gestión de Quizzes
- ✅ **CRUD completo de quizzes** con soft delete
- ✅ **Categorías de quizzes** para organización
- ✅ **Niveles de dificultad** (Fácil, Medio, Difícil)
- ✅ **Gestión de preguntas** con respuestas múltiples (A, B, C, D)
- ✅ **Asociación usuario-quiz** para tracking de creadores
- ✅ **Validación de respuestas** automática

### 🔐 Autenticación y Seguridad
- ✅ **Autenticación JWT** con access tokens y refresh tokens
- ✅ **Refresh tokens** almacenados en cookies httpOnly
- ✅ **Login con Google** (ID token) para login social
- ✅ **Rate limiting** con Throttler (protección contra ataques de fuerza bruta)
- ✅ **Validación de datos** con class-validator y class-transformer
- ✅ **CORS** configurado para desarrollo y producción

### 👥 Gestión de Usuarios
- ✅ **Registro de usuarios** con verificación por email
- ✅ **Verificación de email** mediante tokens únicos
- ✅ **Recuperación de contraseña** con tokens temporales por email
- ✅ **Cambio de contraseña** para usuarios autenticados
- ✅ **CRUD completo** de usuarios con paginación
- ✅ **Soft delete** para usuarios eliminados
- ✅ **Sistema de roles y permisos** granular

### 📊 Tracking y Análisis
- ✅ **Historial de respuestas** por jugador y partida
- ✅ **Tracking de tiempo de respuesta** para scoring
- ✅ **Estadísticas de juego** (respuestas correctas/incorrectas)
- ✅ **Historial de partidas** por sala

### 📧 Comunicaciones
- ✅ **Envío de emails** con plantillas Handlebars
- ✅ **Cola de emails** con BullMQ y Redis para procesamiento asíncrono
- ✅ **Plantillas de email** para verificación, recuperación de contraseña, etc.

## 🛠 Stack Tecnológico

### Core
- **NestJS** v11 - Framework backend progresivo
- **TypeScript** v5.7 - Tipado estático
- **TypeORM** v0.3 - ORM para PostgreSQL
- **PostgreSQL** - Base de datos relacional
- **Socket.IO** v4.8 - WebSockets para comunicación en tiempo real

### Autenticación y Seguridad
- **Passport JWT** - Estrategia de autenticación
- **google-auth-library** - Verificación del ID token de Google
- **bcrypt** - Hashing de contraseñas
- **@nestjs/throttler** - Rate limiting

### Comunicaciones
- **@nestjs-modules/mailer** - Envío de emails
- **Handlebars** - Motor de plantillas para emails
- **BullMQ** - Cola de trabajos con Redis
- **Redis** - Almacenamiento en caché y colas

### Documentación y Validación
- **@nestjs/swagger** - Documentación OpenAPI
- **class-validator** - Validación de DTOs
- **class-transformer** - Transformación de objetos

### Testing
- **Jest** v30 - Framework de testing
- **Supertest** - Testing de endpoints HTTP
- **ts-jest** - Soporte de TypeScript para Jest

## 📁 Estructura del Proyecto

```
src/
├── auth/                          # Módulo de autenticación
│   ├── controllers/               # Controladores de auth, roles y permisos
│   ├── decorators/                # Decoradores personalizados
│   ├── dto/                       # Data Transfer Objects
│   ├── entities/                  # Entidades de base de datos
│   ├── enums/                     # Enumeraciones
│   ├── guard/                     # Guards de autorización
│   ├── services/                  # Servicios de negocio
│   └── strategies/                # Estrategias de Passport
├── users/                         # Módulo de usuarios
│   ├── dto/                       # DTOs de usuarios
│   ├── entities/                  # Entidad User
│   ├── users.controller.ts        # CRUD de usuarios
│   └── users.service.ts           # Lógica de usuarios
├── quiz/                          # Módulo de quizzes
│   ├── dto/                       # DTOs de quiz y categorías
│   ├── entities/                  # Entidades Quiz y QuizCategory
│   ├── enums/                     # Enumeración de dificultad
│   ├── quiz.controller.ts         # CRUD de quizzes
│   ├── quiz.service.ts            # Lógica de quizzes
│   ├── quizCategory.controller.ts # CRUD de categorías
│   └── quizCategory.service.ts    # Lógica de categorías
├── question/                      # Módulo de preguntas
│   ├── dto/                       # DTOs de preguntas
│   ├── entities/                  # Entidad Question
│   ├── enums/                     # Enumeración de respuestas (A,B,C,D)
│   ├── question.controller.ts     # CRUD de preguntas
│   └── question.service.ts        # Lógica de preguntas
├── room/                          # Módulo de salas
│   ├── dto/                       # DTOs de salas
│   ├── entities/                  # Entidad Room
│   ├── enums/                     # Estados de sala
│   ├── room.controller.ts         # API REST de salas
│   ├── room.gateway.ts            # WebSocket Gateway de salas
│   └── room.service.ts            # Lógica de salas
├── game/                          # Módulo de juego
│   ├── dto/                       # DTOs de juego
│   ├── entities/                  # Entidad Game
│   ├── game.gateway.ts            # WebSocket Gateway de juego
│   └── game.service.ts            # Lógica de juego
├── answer/                        # Módulo de respuestas
│   ├── dto/                       # DTOs de respuestas
│   ├── entities/                  # Entidad Answer
│   ├── answer.controller.ts       # API de respuestas
│   └── answer.service.ts          # Lógica de respuestas
├── queue/                         # Módulo de colas
│   └── email.processor.ts         # Procesador de emails
├── config/                        # Configuración
│   ├── dataSource.ts              # Configuración de TypeORM
│   ├── cors.ts                    # Configuración de CORS
│   └── env.validation.ts          # Validación de variables de entorno
├── mails/                         # Plantillas de email
├── interceptors/                  # Interceptores globales
├── exceptionFilters/              # Filtros de excepciones
├── utils/                         # Utilidades
│   └── room-code.helper.ts        # Generador de códigos de sala
├── app.module.ts                  # Módulo principal
└── main.ts                        # Punto de entrada

test/                              # Tests
├── auth/                          # Tests de autenticación
├── users/                         # Tests de usuarios
├── seed-test-data.ts              # Seed para tests
└── jest-setup.ts                  # Configuración de Jest
```

## 🚀 Instalación y Configuración

### Prerrequisitos

- Node.js >= 20
- PostgreSQL >= 17
- Redis >= 7
- pnpm (recomendado) o npm

### Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd quiz-app/api
```

2. **Instalar dependencias**
```bash
pnpm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env.dev
```

Edita el archivo `.env.dev` con tus configuraciones (ver sección [Variables de Entorno](#-variables-de-entorno)). La API carga `.env.<NODE_ENV>` y, sin `NODE_ENV`, usa `.env.dev`.

4. **Levantar servicios con Docker (opcional)**
```bash
docker-compose up -d
```

5. **Ejecutar migraciones** (obligatorio: `synchronize` está desactivado en todos los entornos)
```bash
pnpm run migration:run
```

6. **Iniciar el servidor**
```bash
pnpm run start:dev
```

El servidor estará disponible en `http://localhost:3000` (o el puerto configurado en `.env.dev`)

## 🔐 Variables de Entorno

Crea el archivo `.env.dev` en la carpeta `api/` con las siguientes variables:

```bash
# Servidor
PORT=3000

# Base de datos PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=quiz_app_db

# JWT Secrets
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
REFRESH_TOKEN_SECRET=your_super_secret_refresh_token_key_change_this

# Frontend URL (para redirecciones OAuth)
FRONTEND_URL=http://localhost:3000

# Base de deep links para emails (activación / reset de contraseña)
APP_LINK_BASE=com.arnoldolanda.quizzapp://
# opcional; orígenes permitidos en producción, separados por coma
CORS_ORIGINS=https://app.example.com
# opcional; huella(s) SHA-256 del certificado con que se firma el APK, separadas por coma.
# Se publican en /.well-known/assetlinks.json para que Android abra el link /join/<codigo> en la app.
# Sin ella ese archivo responde 404 y el link se abre en el navegador.
ANDROID_APP_SHA256_FINGERPRINTS=AA:BB:CC:...

# Configuración de Email (ejemplo con Mailtrap)
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USER=your_mailtrap_user
MAIL_PASS=your_mailtrap_password

# Rate Limiting
THROTTLE_TTL=60000        # Tiempo en ms (60 segundos)
THROTTLE_LIMIT=10         # Número de requests permitidos

# Redis (para BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379

# Login con Google (opcional): client ID de tipo Web
GOOGLE_CLIENT_ID=your_google_web_client_id

# AI - generación de preguntas
# Proveedor activo: deepseek | minimax
AI_PROVIDER=deepseek

# DeepSeek - API directa (https://api.deepseek.com). Key de pago directo.
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_MODEL=deepseek-flash

# MiniMax - API compatible con OpenAI (https://api.minimax.io/v1).
# Usar la Subscription Key del Token Plan (no es la API key de pay-as-you-go).
# Plataforma china: https://api.minimax.cn/v1
MINIMAX_API_KEY=your_minimax_subscription_key_here
MINIMAX_MODEL=MiniMax-M3.1-Flash
MINIMAX_BASE_URL=https://api.minimax.io/v1
# low | medium | high | xhigh | max (solo se aplica a los modelos MiniMax-M3*)
MINIMAX_REASONING_EFFORT=low

# Ajustes comunes de generación
AI_MAX_TOKENS=4096
AI_TEMPERATURE=0.8
AI_TIMEOUT_MS=90000
```

## 📝 Comandos Disponibles

### Desarrollo
```bash
pnpm run start          # Iniciar en modo producción
pnpm run start:dev      # Iniciar en modo desarrollo (watch mode)
pnpm run start:debug    # Iniciar en modo debug
pnpm run build          # Compilar el proyecto
```

### Linting y Formato
```bash
pnpm run lint           # Ejecutar ESLint
pnpm run format         # Formatear código con Prettier
```

### Migraciones
```bash
pnpm run migration:generate src/migrations/NombreDelCambio   # Generar migración desde las entidades
pnpm run migration:run        # Ejecutar migraciones
pnpm run migration:rollback   # Revertir última migración
```

Todo cambio de esquema pasa por una migración (`synchronize` siempre está en `false`).
Flujo: modificar la entidad → `migration:run` (la base debe estar al día) → `migration:generate src/migrations/Nombre` → revisar el SQL generado → `migration:run`.
Los comandos usan el entorno de `NODE_ENV` (por defecto `dev`) y nunca borran el esquema. En `NODE_ENV=test` la app arranca desde un esquema vacío y lo construye con las migraciones.

### Testing
```bash
pnpm run test           # Ejecutar tests unitarios
pnpm run test:watch     # Ejecutar tests en modo watch
pnpm run test:cov       # Ejecutar tests con cobertura
pnpm run test:e2e       # Ejecutar tests end-to-end
pnpm run test:debug     # Ejecutar tests en modo debug
```

### Docker Compose (Testing)
```bash
pnpm run test:db-up     # Levantar base de datos de pruebas
pnpm run test:db-down   # Bajar base de datos de pruebas
```

## 🌐 API Endpoints

La API está disponible en `http://localhost:3000/api/v1`

### Autenticación (`/auth`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Registrar nuevo usuario | No |
| POST | `/auth/login` | Iniciar sesión | No |
| POST | `/auth/refresh-token` | Renovar access token | No |
| POST | `/auth/google` | Login con un ID token de Google (`{ idToken }`) | No |
| PATCH | `/auth/activate?token=xxx` | Activar cuenta por email | No |
| GET | `/auth/resend-email-verification?email=xxx` | Reenviar email de verificación | No |
| POST | `/auth/forgot-password` | Solicitar reseteo de contraseña | No |
| GET | `/auth/validate-reset-token/:token` | Validar token de reseteo | No |
| POST | `/auth/reset-password` | Resetear contraseña | No |
| PATCH | `/auth/change-password` | Cambiar contraseña | Sí (JWT) |

### Usuarios (`/users`)

| Método | Endpoint | Descripción | Permisos Requeridos |
|--------|----------|-------------|---------------------|
| GET | `/users` | Listar usuarios (paginado) | `READ_USER` |
| GET | `/users/:id` | Obtener usuario por ID | `READ_USER` |
| POST | `/users` | Crear usuario | `CREATE_USER` |
| PATCH | `/users/:id` | Actualizar usuario | `UPDATE_USER` |
| DELETE | `/users/:id` | Eliminar usuario (soft delete) | `DELETE_USER` |
| POST | `/users/:id/roles` | Asignar rol a usuario | `UPDATE_USER` |
| DELETE | `/users/:id/roles` | Remover rol de usuario | `UPDATE_USER` |

### Quizzes (`/quiz`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| GET | `/quiz` | Listar todos los quizzes | Sí |
| GET | `/quiz/:id` | Obtener quiz por ID | Sí |
| POST | `/quiz` | Crear nuevo quiz | Sí |
| PATCH | `/quiz/:id` | Actualizar quiz | Sí |
| DELETE | `/quiz/:id` | Eliminar quiz (soft delete) | Sí |

### Categorías de Quiz (`/quiz-category`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| GET | `/quiz-category` | Listar todas las categorías | Sí |
| GET | `/quiz-category/:id` | Obtener categoría por ID | Sí |
| POST | `/quiz-category` | Crear nueva categoría | Sí |
| PATCH | `/quiz-category/:id` | Actualizar categoría | Sí |
| DELETE | `/quiz-category/:id` | Eliminar categoría | Sí |

### Preguntas (`/question`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| GET | `/question` | Listar todas las preguntas | Sí |
| GET | `/question/:id` | Obtener pregunta por ID | Sí |
| POST | `/question` | Crear nueva pregunta | Sí |
| PATCH | `/question/:id` | Actualizar pregunta | Sí |
| DELETE | `/question/:id` | Eliminar pregunta | Sí |

### Salas (`/room`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| GET | `/room` | Listar todas las salas | Sí |
| GET | `/room/:id` | Obtener sala por ID | Sí |
| POST | `/room` | Crear nueva sala | Sí |
| GET | `/room/code/:code` | Obtener sala por código | Sí |

### Respuestas (`/answer`)

| Método | Endpoint | Descripción | Autenticación |
|--------|----------|-------------|---------------|
| GET | `/answer/game/:gameId` | Obtener respuestas por juego | Sí |
| GET | `/answer/player/:playerId` | Obtener respuestas por jugador | Sí |

## 🔌 WebSocket Events

La aplicación utiliza Socket.IO para comunicación en tiempo real. Conéctate a `ws://localhost:3000`

### Eventos de Sala (Room)

#### Cliente → Servidor

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `join-room` | `{ roomCode: string, playerId: string }` | Unirse a una sala |
| `leave-room` | `{ roomCode: string, playerId: string }` | Salir de una sala |
| `select-quiz` | `{ roomCode: string, quizId: string }` | Seleccionar quiz (solo host) |
| `close-room` | `{ roomCode: string, hostId: string }` | Cerrar sala (solo host) |

#### Servidor → Cliente

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `player-joined` | `{ player: User, totalPlayers: number, players: User[] }` | Jugador se unió |
| `player-left` | `{ playerId: string, totalPlayers: number, players: User[] }` | Jugador salió |
| `player-disconnected` | `{ playerId: string, message: string }` | Jugador desconectado |
| `quiz-selected` | `{ quiz: Quiz, game: { id: string } }` | Quiz seleccionado |
| `room-closed` | `{ roomCode: string, reason: string, message: string }` | Sala cerrada |

### Eventos de Juego (Game)

#### Cliente → Servidor

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `start-game` | `gameId: string` | Iniciar juego (solo host) |
| `submit-answer` | `{ gameId: string, playerId: string, questionId: string, answer: 'A'\|'B'\|'C'\|'D' }` | Enviar respuesta |
| `reconnect-game` | `{ gameId: string, playerId: string }` | Reconectar a juego |

#### Servidor → Cliente

| Evento | Payload | Descripción |
|--------|---------|-------------|
| `game-started` | `{ gameId: string, totalQuestions: number }` | Juego iniciado |
| `question-start` | `{ questionIndex: number, question: Question, timeLimit: number }` | Nueva pregunta |
| `answer-submitted` | `{ playerId: string, playerName: string }` | Respuesta recibida |
| `question-end` | `{ correctAnswer: string, leaderboard: Player[], questionStats: Stats }` | Fin de pregunta |
| `game-end` | `{ finalLeaderboard: Player[], gameStats: Stats }` | Fin de juego |

## 🎮 Flujo del Juego

### 1. Creación de Sala
```typescript
// Host crea una sala
POST /api/v1/room
Response: { id: "uuid", roomCode: "ABCD1234", status: "waiting", ... }
```

### 2. Unirse a Sala
```typescript
// Jugadores se conectan via WebSocket
socket.emit('join-room', { 
  roomCode: "ABCD1234", 
  playerId: "user-uuid" 
});

// Todos reciben notificación
socket.on('player-joined', (data) => {
  console.log(`${data.player.name} se unió. Total: ${data.totalPlayers}`);
});
```

### 3. Selección de Quiz
```typescript
// Host selecciona un quiz
socket.emit('select-quiz', { 
  roomCode: "ABCD1234", 
  quizId: "quiz-uuid" 
});

// Todos reciben el quiz seleccionado
socket.on('quiz-selected', (data) => {
  console.log(`Quiz: ${data.quiz.name}, ${data.quiz.totalQuestions} preguntas`);
});
```

### 4. Inicio del Juego
```typescript
// Host inicia el juego
socket.emit('start-game', gameId);

// Todos reciben confirmación
socket.on('game-started', (data) => {
  console.log(`Juego iniciado! ${data.totalQuestions} preguntas`);
});

// Primera pregunta se envía automáticamente
socket.on('question-start', (data) => {
  console.log(`Pregunta ${data.questionIndex + 1}: ${data.question.text}`);
  console.log(`Tiempo límite: ${data.timeLimit}ms`);
});
```

### 5. Responder Preguntas
```typescript
// Jugador envía respuesta
socket.emit('submit-answer', {
  gameId: "game-uuid",
  playerId: "user-uuid",
  questionId: "question-uuid",
  answer: "A"
});

// Todos ven quién respondió
socket.on('answer-submitted', (data) => {
  console.log(`${data.playerName} respondió!`);
});
```

### 6. Resultados de Pregunta
```typescript
// Después del tiempo límite
socket.on('question-end', (data) => {
  console.log(`Respuesta correcta: ${data.correctAnswer}`);
  console.log('Leaderboard:', data.leaderboard);
  // [{ playerId, playerName, score, correctAnswers, avgResponseTime }]
});

// Siguiente pregunta se envía automáticamente
```

### 7. Fin del Juego
```typescript
// Después de la última pregunta
socket.on('game-end', (data) => {
  console.log('¡Juego terminado!');
  console.log('Ganador:', data.finalLeaderboard[0]);
  console.log('Estadísticas:', data.gameStats);
});
```

## 🔒 Sistema de Permisos

El proyecto implementa un sistema de control de acceso basado en permisos granulares (RBAC - Role-Based Access Control).

### Permisos Disponibles

```typescript
enum Permission {
  // Usuarios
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

  // Permisos
  MANAGE_PERMISSION = 'manage:permission',
  CREATE_PERMISSION = 'create:permission',
  READ_PERMISSION = 'read:permission',
  UPDATE_PERMISSION = 'update:permission',
  DELETE_PERMISSION = 'delete:permission',
}
```

### Uso del Decorador `@Auth()`

```typescript
// Requiere autenticación JWT y permiso específico
@Auth({ permissions: [Permission.CREATE_USER] })
@Post()
create(@Body() createUserDto: CreateUserDto) {
  return this.usersService.create(createUserDto);
}
```

## 📚 Documentación Swagger

La API incluye documentación interactiva generada automáticamente con Swagger/OpenAPI.

### Acceder a Swagger UI

Una vez que el servidor esté corriendo, accede a:

```
http://localhost:3000/api/v1/docs
```

### Usar Autenticación en Swagger

1. Haz login en `/auth/login` para obtener el token
2. Copia el `access_token` de la respuesta
3. Haz clic en el botón "Authorize" (🔒) en la parte superior
4. Ingresa: `Bearer <tu_token>`
5. Ahora puedes probar endpoints protegidos

## 🧪 Testing

El proyecto incluye tests unitarios y de integración completos.

### Ejecutar Tests

```bash
# Tests unitarios
pnpm run test

# Tests en modo watch
pnpm run test:watch

# Tests con cobertura
pnpm run test:cov

# Tests E2E
pnpm run test:e2e
```

## 🐳 Docker Compose

El proyecto incluye configuración completa de Docker para desarrollo y producción.

### Servicios Incluidos (docker-compose.yml)

- **postgres**: PostgreSQL 17 en puerto `5432`
- **redis**: Redis 7 en puerto `6379`
- **app**: Aplicación NestJS en puerto `3000`

### Despliegue con Docker

```bash
# Construir imágenes y levantar servicios
docker-compose up -d

# Ver logs
docker-compose logs -f app

# Ejecutar migraciones
docker-compose exec app pnpm migration:run

# Detener servicios
docker-compose down
```

## 🔧 Troubleshooting

### Error: `ECONNREFUSED ::1:6379`

**Causa**: Redis no está corriendo

**Solución**:
```bash
# Opción 1: Levantar Redis con Docker
docker run -d -p 6379:6379 redis:7-alpine

# Opción 2: Usar docker-compose
docker-compose up -d redis
```

### Error: `relation "users" does not exist`

**Causa**: Las tablas no se han creado en la base de datos

**Solución**:
```bash
# Ejecutar migraciones
pnpm run migration:run

# O habilitar sincronización automática (solo desarrollo)
# En dataSource.ts: synchronize: true
```

### WebSocket no conecta

**Causa**: CORS o configuración de Socket.IO

**Solución**:
1. Verifica que el frontend esté en la lista de orígenes permitidos en `main.ts`
2. Asegúrate de que el puerto sea el correcto
3. Revisa la configuración de CORS en `src/config/cors.ts`

## 📄 Licencia

Este proyecto se distribuye bajo la licencia [MIT](../LICENSE).

## 👥 Autor

**Artidev**

---

Para más información, consulta la [documentación en inglés](./README.en.md).

## Seed inicial

El seed ya no es una ruta HTTP. Se corre como comando en el servidor y crea los roles, los permisos y el primer admin con tus credenciales (no hay contraseña por defecto):

```bash
read -rsp 'Clave del admin: ' SEED_ADMIN_PASSWORD && export SEED_ADMIN_PASSWORD
SEED_ADMIN_EMAIL=vos@ejemplo.com pnpm seed
# en Docker: docker compose exec -e SEED_ADMIN_EMAIL -e SEED_ADMIN_PASSWORD app pnpm seed
```

Leé la clave con `read -s` (como arriba) o desde un archivo de entorno: así no queda escrita en el historial del shell ni en la lista de procesos.

Si la base ya tiene el rol `admin`, no hace nada (y no pide las variables). **Ojo:** una base sembrada con la ruta `POST /seed` anterior conserva un admin `admin@gmail.com` con la clave `password`. El comando no lo rota: cambiá esa clave o borrá ese usuario a mano.
