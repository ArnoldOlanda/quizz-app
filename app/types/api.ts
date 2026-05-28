export interface ApiResponse<T> {
  status: 'success';
  timestamp: string;
  data: T;
}

export interface ApiMessageResponse {
  status: 'success';
  timestamp: string;
  data: {
    message: string;
  };
}

export interface ApiErrorDetail {
  statusCode: number;
  message: string | string[];
  error?: string;
}
