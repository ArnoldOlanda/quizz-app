# Quiz App

Trivia multijugador en tiempo real para el celular. Un anfitrión crea una sala, comparte el código, y los jugadores responden la misma pregunta al mismo tiempo, con temporizador y ranking en vivo. También se puede practicar solo y crear quizzes propios, con ayuda de IA.

Es un monorepo con dos paquetes:

| Paquete | Qué es | Stack |
|---------|--------|-------|
| [`api/`](api) | Backend REST + WebSockets | NestJS, TypeORM, PostgreSQL, Redis, Socket.IO |
| [`app/`](app) | App móvil (Android, iOS y web) | Expo, React Native, Expo Router, Zustand, React Query |

## Características

- **Salas en vivo:** código de 8 caracteres que se copia o se comparte por WhatsApp y otras apps, lobby con jugadores, rondas sincronizadas con temporizador y ranking final.
- **Práctica individual:** juego en solitario con resumen de respuestas.
- **Quizzes propios:** categorías, niveles de dificultad y preguntas de opción múltiple (A a D).
- **Generación con IA:** crea preguntas a partir de un tema (DeepSeek o MiniMax).
- **Cuentas:** registro con activación por correo, recuperación de contraseña, login con Google, historial y estadísticas.

## Inicio rápido

Necesitás [Node.js](https://nodejs.org) 20 o superior, [pnpm](https://pnpm.io) 10 (la versión exacta está en el campo `packageManager` de `package.json`) y [Docker](https://www.docker.com) para la base de datos y Redis.

```bash
# 1. Dependencias de todo el monorepo
pnpm install

# 2. PostgreSQL y Redis locales
cd api && docker compose up -d postgres redis

# 3. Variables de entorno de la API (ver la tabla de abajo)
#    Se cargan desde api/.env.dev

# 4. Migraciones (obligatorias: `synchronize` está desactivado)
pnpm --filter api migration:run

# 5. API en http://localhost:3000
pnpm dev

# 6. App (en otra terminal)
pnpm app:start
```

Comprobá que la API responde: `http://localhost:3000/api/v1/health` debe devolver `status: ok`, y la documentación Swagger está en `http://localhost:3000/api/v1/docs`.

### Variables de entorno de la API

La API lee `api/.env.dev` (o `.env.<NODE_ENV>`). Si falta una variable obligatoria, arranca con un error que las nombra. Hay un ejemplo en [`api/.env.example`](api/.env.example).

| Grupo | Variables |
|-------|-----------|
| Servidor | `PORT`, `NODE_ENV`, `CORS_ORIGINS` |
| PostgreSQL | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` (solo si tu Redis la exige) |
| Sesiones | `JWT_SECRET`, `REFRESH_TOKEN_SECRET` |
| Enlaces | `FRONTEND_URL`, `APP_LINK_BASE` (por ejemplo `com.arnoldolanda.quizzapp://`) |
| Link para compartir sala (opcional) | `ANDROID_APP_SHA256_FINGERPRINTS`: huella(s) SHA-256 del certificado de firma del APK, separadas por coma. Hace que `https://<api>/join/<codigo>` abra la app (ver abajo) |
| Correo | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS` |
| Límite de peticiones | `THROTTLE_TTL`, `THROTTLE_LIMIT` |
| Google (login social, opcional) | `GOOGLE_CLIENT_ID` (el client ID de tipo **Web**) |
| IA (opcional) | `AI_PROVIDER` (`deepseek` o `minimax`), `DEEPSEEK_API_KEY`, `MINIMAX_API_KEY` |
| Imágenes (opcional) | `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |

El puerto de PostgreSQL que publica `docker compose` es `5434` por defecto: alineá `DB_PORT` con ese valor.

### Login con Google

El usuario que entra con Google queda activo al instante (Google ya verificó su correo), así que este camino no necesita SMTP. El app obtiene un ID token con `@react-native-google-signin/google-signin` y el API lo valida en `POST /auth/google`.

1. En Google Cloud, creá la pantalla de consentimiento de OAuth y dos client IDs: uno de tipo **Web** y uno de tipo **Android** (paquete `com.arnoldolanda.quizzapp` y el SHA-1 de la firma que usa EAS: `eas credentials`).
2. En el API definí `GOOGLE_CLIENT_ID` con el client ID **Web**.
3. En el app definí `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` con ese mismo client ID **Web** (en los builds de EAS, como variable de entorno del perfil o de EAS).
4. Hacé un build nuevo: el módulo es nativo y no funciona en Expo Go. Sin la variable, el botón avisa que Google no está disponible.

Si el correo ya estaba registrado pero sin activar, entrar con Google activa la cuenta y descarta la contraseña que se había puesto al registrarse.

### Compartir el código de una sala

El botón **Compartir** del lobby manda el código y un link `https://<api>/join/<codigo>`, que WhatsApp y otras apps hacen tocable. Con el link verificado, Android abre la app directo y la persona entra a la sala sin tocar nada más; si no hay sesión, el código espera al login. Si ya estaba en el lobby de otra sala, sale de ella y entra a la del link; si estaba en una partida en curso, el link no la saca (se le avisa). Un código inválido o de una sala cerrada muestra el error y deja el código en el campo para reintentar.

1. Sacá la huella SHA-256 del certificado con que se firma el APK (`eas credentials`, Android, keystore).
2. En el API definí `ANDROID_APP_SHA256_FINGERPRINTS` con esa huella (varias, separadas por coma). El API la publica en `/.well-known/assetlinks.json`.
3. Hacé un build nuevo del app: el filtro de links vive en `app.json` (`android.intentFilters`) y su host tiene que ser el del API (hoy el de Railway).
4. Comprobá la verificación con `adb shell pm get-app-links com.arnoldolanda.quizzapp` (el host tiene que figurar como `verified`).

Sin la huella, o si el link no se verifica, el link se abre en el navegador y muestra una página mínima con el código y un botón "Abrir en la app".

### Probar la app en un celular

Por defecto la app apunta a un servidor de desarrollo local fijo (`app/lib/config.ts`). Para usar otra URL, definí `EXPO_PUBLIC_API_URL` con la base **sin** `/api/v1`:

```bash
# Tu API local, desde un celular en la misma red Wi-Fi
EXPO_PUBLIC_API_URL=http://<ip-de-tu-pc>:3000 pnpm app:start

# Un servidor desplegado
EXPO_PUBLIC_API_URL=https://<tu-dominio> pnpm app:start
```

Expo fija el valor al empaquetar, así que reiniciá Metro con `-c` si lo cambiás.

### Primer usuario administrador

La API incluye un comando que crea los roles, los permisos y el primer administrador. No es una ruta HTTP:

```bash
SEED_ADMIN_EMAIL=vos@ejemplo.com SEED_ADMIN_PASSWORD=<una-contraseña> pnpm --filter api seed
```

Si la base ya fue inicializada, no hace nada.

## Comandos

Se ejecutan desde la raíz del repositorio.

| Comando | Qué hace |
|---------|----------|
| `pnpm dev` | Inicia la API en modo desarrollo (alias de `api:dev`) |
| `pnpm api:build` | Compila la API |
| `pnpm api:test` | Tests de la API (necesitan la base de pruebas, ver abajo) |
| `pnpm api:lint` | Lint de la API |
| `pnpm app:start` | Inicia Expo (Metro) |
| `pnpm app:android` / `pnpm app:ios` | Compila y corre la app en un emulador o dispositivo |
| `pnpm app:test` | Tests de la app |
| `pnpm app:lint` | Lint de la app |
| `pnpm app:build:dev` | APK de desarrollo con EAS (dev client, se conecta a Metro) |
| `pnpm app:build:preview` | APK de release con EAS, apuntando al servidor desplegado |

Los comandos de migraciones (`migration:generate`, `migration:run`, `migration:rollback`) y el resto de scripts viven en [`api/package.json`](api/package.json). Todo cambio de esquema pasa por una migración.

## Tests

```bash
# App
pnpm app:test

# API: levantá primero la base de datos de pruebas
cd api
pnpm test:db-up
pnpm test
pnpm test:db-down
```

## Despliegue

La API se despliega en [Railway](https://railway.com) con tres servicios: la API, PostgreSQL y Redis. Cada push a `main` redespliega la API.

- **Imagen:** [`api/Dockerfile`](api/Dockerfile) construye con la **raíz del repositorio** como contexto, porque la API instala desde el lockfile del workspace (`docker build -f api/Dockerfile .`).
- **Railway:** dejá el Root Directory vacío y definí `RAILWAY_DOCKERFILE_PATH=/api/Dockerfile`. Las variables de base de datos y Redis se conectan por referencia a esos servicios.
- **Migraciones:** el contenedor las ejecuta al arrancar y se detiene si alguna falla.
- **Healthcheck:** `GET /api/v1/health`.
- **App móvil:** [`app/eas.json`](app/eas.json) define dos perfiles de EAS Build, `development` y `preview`. El segundo embebe `EXPO_PUBLIC_API_URL` apuntando al servidor desplegado.

### Estado actual

| Pendiente | Detalle |
|-----------|---------|
| Correo | El plan Hobby de Railway bloquea SMTP. Falta enviar por la API HTTPS de un proveedor (por ejemplo Resend, que requiere un dominio verificado). Hasta entonces no salen los correos de activación ni de recuperación. |
| Login con Google | El código está listo. Falta crear los client IDs en Google Cloud y cargar las variables (ver [Login con Google](#login-con-google)). |
| Enlaces para unirse a una sala | Hoy se comparte el código. Un enlace `https://` que abra la app necesita Android App Links. |

## Estructura del repositorio

```text
quiz-app/
├── api/                  # Backend NestJS
│   ├── src/              # Módulos: auth, users, quiz, question, room, game, answer, ai, ...
│   ├── test/             # Tests unitarios y e2e
│   ├── Dockerfile
│   └── docker-compose.yml
├── app/                  # App Expo
│   ├── app/              # Rutas (Expo Router): (auth) y (app)
│   ├── components/       # Componentes de UI
│   ├── stores/           # Estado (Zustand)
│   ├── services/         # Llamadas a la API
│   ├── hooks/            # Hooks de datos y sockets
│   └── eas.json          # Perfiles de EAS Build
├── odd/                  # Especificaciones y tareas de las funcionalidades
└── pnpm-workspace.yaml
```

## Documentación

- [API: guía completa](api/README.md) ([English](api/README.en.md)): endpoints, eventos WebSocket, flujo del juego y permisos.
- [Producto de la app](app/PRODUCT.md): usuarios, propósito y restricciones.
- [Diseño de la app](app/DESIGN.md): sistema visual "Mesa de ronda".
- Swagger de la API: `/api/v1/docs` en el servidor que corras.

## Licencia

[MIT](LICENSE) © 2026 Artidev.

## Contribuir

1. Creá una rama a partir de `main`.
2. Hacé cambios chicos y con tests; las pruebas y el lint tienen que pasar (`pnpm api:test`, `pnpm app:test`, `pnpm api:lint`, `pnpm app:lint`).
3. Escribí los commits con [Conventional Commits](https://www.conventionalcommits.org) (`feat(app): ...`, `fix(api): ...`).
4. Abrí un pull request describiendo el cambio y cómo lo verificaste.
