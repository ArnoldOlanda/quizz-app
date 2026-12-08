import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib';
import { useAuthStore } from '@/stores/auth.store';
import type { ApiResponse } from '@/types';

/** The image the gallery handed back, as far as the upload needs it. */
export interface PickedImage {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function nameOf(image: PickedImage): string {
  return image.fileName || image.uri.split('/').pop() || 'avatar.jpg';
}

function typeOf(image: PickedImage, name: string): string {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return image.mimeType || MIME_BY_EXTENSION[extension] || 'image/jpeg';
}

export const userService = {
  /** Uploads the signed-in user's photo and returns its new URL. */
  async uploadAvatar(image: PickedImage): Promise<string> {
    const name = nameOf(image);
    const form = new FormData();
    // React Native reads a file from a { uri, name, type } descriptor.
    form.append('file', {
      uri: image.uri,
      name,
      type: typeOf(image, name),
    } as unknown as Blob);

    const response = await api.post<ApiResponse<{ avatar: string }>>(
      '/users/me/avatar',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data.data.avatar;
  },
};

/** Uploads a photo and puts the new URL on the signed-in user. */
export function useUploadAvatar() {
  return useMutation({
    mutationFn: (image: PickedImage) => userService.uploadAvatar(image),
    onSuccess: (avatar) => {
      const { user, setUser } = useAuthStore.getState();
      if (user) {
        setUser({ ...user, avatar });
      }
    },
  });
}
