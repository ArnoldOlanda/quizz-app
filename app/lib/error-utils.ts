import axios, { type AxiosError } from 'axios';
import type { ApiErrorDetail } from '@/types';

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ data?: { message?: string | string[] }; message?: string }>;
    const data = axiosError.response?.data;

    if (data?.data?.message) {
      return Array.isArray(data.data.message)
        ? data.data.message.join(', ')
        : data.data.message;
    }

    if (data?.message) {
      return Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message;
    }

    return axiosError.message || 'Error de conexión';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Error desconocido';
};
