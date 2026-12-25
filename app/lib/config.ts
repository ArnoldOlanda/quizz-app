import { Platform } from 'react-native';

/*
 * EXPO_PUBLIC_API_URL points the app at a deployed server, for example
 * https://api-production-xxxx.up.railway.app. Expo inlines it at build time and
 * the reference has to stay a literal `process.env.EXPO_PUBLIC_*` access.
 * When it is not set, the app talks to the local development server.
 */
const REMOTE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

const API_BASE_URL = REMOTE_URL
  ? `${REMOTE_URL}/api/v1`
  : Platform.select({
      android: 'http://192.168.1.100:3000/api/v1',
      ios: 'http://192.168.1.100:3000/api/v1',
      web: 'http://localhost:3000/api/v1',
      default: 'http://localhost:3000/api/v1',
    });

const SOCKET_URL =
  REMOTE_URL ||
  Platform.select({
    android: 'http://192.168.1.100:3000',
    ios: 'http://192.168.1.100:3000',
    web: 'http://localhost:3000',
    default: 'http://localhost:3000',
  });

export const config = {
  apiBaseUrl: API_BASE_URL!,
  socketUrl: SOCKET_URL!,
};
