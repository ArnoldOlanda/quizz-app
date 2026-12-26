# Quiz App: app móvil

App de trivia multijugador en tiempo real hecha con [Expo](https://expo.dev) y React Native (Android, iOS y web). Para levantar todo el proyecto (API, base de datos y app), empezá por el [README de la raíz](../README.md).

## Stack

| Área | Tecnología |
|------|------------|
| Framework | Expo SDK 58, React Native 0.88, React 19 |
| Navegación | Expo Router (rutas en `app/`) |
| Estado | Zustand (cliente) y TanStack Query (datos del servidor) |
| Tiempo real | Socket.IO |
| Formularios | React Hook Form y Zod |
| Animaciones | Reanimated y Gesture Handler |
| Tests | Jest (`jest-expo`) y Testing Library |

## Comandos

Se ejecutan desde `app/`, o desde la raíz con el prefijo `app:` (por ejemplo `pnpm app:start`).

| Comando | Qué hace |
|---------|----------|
| `pnpm start` | Inicia Metro |
| `pnpm android` / `pnpm ios` | Compila y corre en un emulador o dispositivo |
| `pnpm web` | Corre la versión web |
| `pnpm test` | Tests (`test:watch` y `test:coverage` también existen) |
| `pnpm lint` | Lint |
| `pnpm build:dev` | APK de desarrollo con EAS (dev client) |
| `pnpm build:preview` | APK de release con EAS, apuntando al servidor desplegado |

## URL del backend

El login con Google necesita `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (el client ID de tipo Web, el mismo que `GOOGLE_CLIENT_ID` del API) y un build nativo: no funciona en Expo Go. Los pasos están en el [README de la raíz](../README.md#login-con-google).

Por defecto la app apunta a un servidor de desarrollo local fijo (`lib/config.ts`). Para usar otro, definí `EXPO_PUBLIC_API_URL` con la URL base, sin `/api/v1`:

```bash
EXPO_PUBLIC_API_URL=https://api-production-xxxx.up.railway.app npx expo start -c
```

Expo fija el valor al empaquetar, así que reiniciá Metro con `-c` (borra la caché) cada vez que lo cambies. Los builds de EAS la reciben desde el perfil `env` de [`eas.json`](eas.json).

## Builds con EAS

[`eas.json`](eas.json) define dos perfiles:

| Perfil | Resultado | Cuándo usarlo |
|--------|-----------|---------------|
| `development` | APK con dev client que se conecta a tu Metro | Desarrollar con módulos nativos |
| `preview` | APK de release con el JavaScript embebido y `EXPO_PUBLIC_API_URL` apuntando al servidor desplegado | Probar la app sin Metro, o compartirla |

En el primer build, EAS pregunta si genera la keystore de Android, por eso conviene lanzarlo desde una terminal interactiva.

## Estructura

```text
app/
├── app/          # Rutas de Expo Router: (auth) y (app) con tabs, quiz, room y game
├── components/   # Componentes de UI (ui/ contiene los primitivos)
├── stores/       # Estado de Zustand
├── services/     # Llamadas a la API
├── hooks/        # Hooks de datos, sockets y autenticación
├── schemas/      # Validaciones con Zod
├── lib/          # Cliente HTTP, socket, configuración y utilidades
├── constants/    # Constantes y sistema de diseño
└── theme/        # Tema de navegación
```

## Documentación

- [Producto](PRODUCT.md): usuarios, propósito y restricciones.
- [Diseño](DESIGN.md): sistema visual "Mesa de ronda".
- [Licencia MIT](../LICENSE).
