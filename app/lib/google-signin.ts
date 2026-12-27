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

export const isGoogleSignInConfigured = (): boolean => Boolean(WEB_CLIENT_ID);

/**
 * Opens the Google account picker and returns the ID token the API verifies.
 * Returns null when the user closes the picker.
 */
export async function getGoogleIdToken(): Promise<string | null> {
  if (!WEB_CLIENT_ID) {
    throw new Error(UNAVAILABLE_MESSAGE);
  }

  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    configured = true;
  }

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
