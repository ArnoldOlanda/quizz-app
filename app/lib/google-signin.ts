import { GoogleSignin } from '@react-native-google-signin/google-signin';

/*
 * EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is the OAuth client ID of type "Web" from
 * Google Cloud. The API verifies the ID token against it, so it has to be the
 * same value as the API's GOOGLE_CLIENT_ID. Expo inlines it at build time and
 * the reference has to stay a literal `process.env.EXPO_PUBLIC_*` access.
 */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();

const UNAVAILABLE_MESSAGE =
  'El ingreso con Google no está disponible en esta versión';

let configured = false;

function ensureConfigured(webClientId: string): void {
  if (!configured) {
    GoogleSignin.configure({ webClientId });
    configured = true;
  }
}

export const isGoogleSignInConfigured = (): boolean => Boolean(WEB_CLIENT_ID);

/**
 * Opens the Google account picker and returns the ID token the API verifies.
 * Returns null when the user closes the picker.
 */
export async function getGoogleIdToken(): Promise<string | null> {
  if (!WEB_CLIENT_ID) {
    throw new Error(UNAVAILABLE_MESSAGE);
  }

  ensureConfigured(WEB_CLIENT_ID);

  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();

  if (response.type !== 'success') {
    return null;
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error('Google no devolvió un token de identidad');
  }

  return idToken;
}

/**
 * Clears the account Google Sign-In keeps on the device. Without it the next
 * sign-in reuses that account silently instead of showing the picker. It
 * never rejects: an app logout must not depend on Google being reachable.
 */
export async function signOutFromGoogle(): Promise<void> {
  if (!WEB_CLIENT_ID) {
    return;
  }

  try {
    ensureConfigured(WEB_CLIENT_ID);
    await GoogleSignin.signOut();
  } catch {
    // Nothing to clear, or Play Services is unavailable.
  }
}
