/** Android application id the share links open (matches app.json). */
export const ANDROID_PACKAGE = 'com.arnoldolanda.quizzapp';

/**
 * Routes served at the root of the host, outside the `api/v1` prefix: Android
 * fetches `/.well-known/assetlinks.json` from the domain itself, and the join
 * link has to be short enough to read well in a chat.
 */
export const SHARE_ROUTES_OUTSIDE_PREFIX = [
  'join/:roomCode',
  '.well-known/assetlinks.json',
];

const ROOM_CODE_PATTERN = /^[A-Z0-9]{8}$/;

/** Same alphabet and length as `generateRoomCode`. */
export function isRoomCode(value: string): boolean {
  return ROOM_CODE_PATTERN.test(value);
}

/** Splits the comma-separated env value into upper-cased fingerprints. */
export function parseFingerprints(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((item) => item.trim().toUpperCase())
    .filter((item) => item.length > 0);
}

/** The Digital Asset Links document, or null while no fingerprint is set. */
export function buildAssetLinks(fingerprints: string[]) {
  if (fingerprints.length === 0) {
    return null;
  }
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: ANDROID_PACKAGE,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

/** `<base>/join/<code>` with exactly one separator between base and path. */
export function buildJoinDeepLink(base: string, roomCode: string): string {
  const prefix = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/$/.test(base)
    ? base
    : `${base.replace(/\/+$/, '')}/`;
  return `${prefix}join/${roomCode}`;
}

/**
 * Fallback for a person who opens the https link without the app handling it
 * (not installed, link not verified, desktop browser). The room code is
 * validated by the caller, so it is safe to place in the markup.
 */
export function renderJoinPage(roomCode: string, appLinkBase: string): string {
  const deepLink = buildJoinDeepLink(appLinkBase, roomCode);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sala ${roomCode} - Quiz App</title>
<style>body{font-family:system-ui,sans-serif;background:#444;color:#fff;text-align:center;padding:3rem 1.5rem}code{display:block;font-size:2rem;letter-spacing:.2em;margin:1rem 0}a{color:#4da3d9}</style>
</head>
<body>
<h1>Te invitaron a una sala</h1>
<p>Código de sala</p>
<code>${roomCode}</code>
<p><a href="${deepLink}">Abrir en la app</a></p>
<p>Si no tienes Quiz App instalada, instálala e ingresa este código en "Unirse con código".</p>
</body>
</html>
`;
}
