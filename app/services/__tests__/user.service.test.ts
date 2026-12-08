jest.mock('@/lib', () => ({
  api: {
    post: jest.fn(),
  },
}));

import { api } from '@/lib';
import { userService } from '../user.service';

const mockedApi = jest.mocked(api);

type FormPart = {
  fieldName: string;
  uri?: string;
  name?: string;
  type?: string;
};

/** Records what is appended; the jest runtime has no React Native FormData. */
class RecordingFormData {
  parts: FormPart[] = [];

  append(fieldName: string, value: object) {
    this.parts.push({ fieldName, ...value });
  }
}

function partsOf(form: unknown): FormPart[] {
  return (form as RecordingFormData).parts;
}

const originalFormData = global.FormData;

beforeAll(() => {
  global.FormData = RecordingFormData as unknown as typeof FormData;
});

afterAll(() => {
  global.FormData = originalFormData;
});

describe('userService.uploadAvatar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POSTs the image as multipart field "file" and returns the new avatar url', async () => {
    mockedApi.post.mockResolvedValueOnce({
      data: { data: { avatar: 'https://cdn.example/a.png' } },
    } as never);

    const avatar = await userService.uploadAvatar({
      uri: 'file:///pick/me.jpg',
      mimeType: 'image/jpeg',
      fileName: 'me.jpg',
    });

    expect(avatar).toBe('https://cdn.example/a.png');
    expect(mockedApi.post).toHaveBeenCalledTimes(1);

    const [url, body, config] = mockedApi.post.mock.calls[0];
    expect(url).toBe('/users/me/avatar');
    expect(config).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } });

    const [part] = partsOf(body);
    expect(part.fieldName).toBe('file');
    expect(part.uri).toBe('file:///pick/me.jpg');
    expect(part.name).toBe('me.jpg');
    expect(part.type).toBe('image/jpeg');
  });

  it('falls back to a name and type derived from the picked image', async () => {
    mockedApi.post.mockResolvedValueOnce({
      data: { data: { avatar: 'https://cdn.example/a.png' } },
    } as never);

    await userService.uploadAvatar({ uri: 'file:///pick/photo.png' });

    const [part] = partsOf(mockedApi.post.mock.calls[0][1]);
    expect(part.name).toBe('photo.png');
    expect(part.type).toBe('image/png');
  });

  it('lets the request error through so the caller can report it', async () => {
    mockedApi.post.mockRejectedValueOnce(new Error('413'));

    await expect(
      userService.uploadAvatar({ uri: 'file:///pick/me.jpg' })
    ).rejects.toThrow('413');
  });
});
