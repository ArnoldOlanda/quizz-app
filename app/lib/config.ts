import { Platform } from 'react-native';

const API_BASE_URL = Platform.select({
  android: 'http://192.168.1.100:3000/api/v1',
  ios: 'http://192.168.1.100:3000/api/v1',
  web: 'http://localhost:3000/api/v1',
  default: 'http://localhost:3000/api/v1',
});

export const config = {
  apiBaseUrl: API_BASE_URL!,
  socketUrl: Platform.select({
    android: 'http://192.168.1.100:3000',
    ios: 'http://192.168.1.100:3000',
    web: 'http://localhost:3000',
    default: 'http://localhost:3000',
  })!,
};
