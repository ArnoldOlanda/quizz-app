import { PassThrough } from 'stream';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';

const mockUploadStream = jest.fn();

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: (...args: unknown[]) => mockUploadStream(...args),
    },
  },
}));

import {
  AVATAR_MAX_BYTES,
  AVATAR_FOLDER,
  FilesService,
} from 'src/files/files.service';

function file(overrides: Partial<Express.Multer.File> = {}) {
  return {
    mimetype: 'image/png',
    size: 1024,
    buffer: Buffer.from('fake-image'),
    ...overrides,
  } as Express.Multer.File;
}

/** Cloudinary stub: the stream resolves the callback once it is ended. */
function uploadSucceeds(url: string) {
  mockUploadStream.mockImplementation(
    (_options: unknown, callback: (e: unknown, r: unknown) => void) => {
      const stream = new PassThrough();
      stream.on('finish', () => callback(undefined, { secure_url: url }));
      stream.resume();
      return stream;
    },
  );
}

describe('FilesService.uploadAvatar', () => {
  let service: FilesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new FilesService();
  });

  it('uploads to one fixed public id per user and returns the secure url', async () => {
    uploadSucceeds('https://res.cloudinary.com/demo/avatar.png');

    await expect(service.uploadAvatar('user-1', file())).resolves.toBe(
      'https://res.cloudinary.com/demo/avatar.png',
    );

    expect(mockUploadStream).toHaveBeenCalledTimes(1);
    expect(mockUploadStream.mock.calls[0][0]).toEqual({
      folder: AVATAR_FOLDER,
      public_id: 'user-1',
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
    });
  });

  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s', async (mimetype) => {
    uploadSucceeds('https://res.cloudinary.com/demo/a');

    await expect(
      service.uploadAvatar('user-1', file({ mimetype })),
    ).resolves.toBe('https://res.cloudinary.com/demo/a');
  });

  it.each(['image/gif', 'application/pdf', 'text/plain'])(
    'rejects %s without calling Cloudinary',
    async (mimetype) => {
      await expect(
        service.uploadAvatar('user-1', file({ mimetype })),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockUploadStream).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing file', async () => {
    await expect(
      service.uploadAvatar('user-1', undefined),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it('rejects a file over the size limit without calling Cloudinary', async () => {
    await expect(
      service.uploadAvatar('user-1', file({ size: AVATAR_MAX_BYTES + 1 })),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it('accepts a file exactly at the size limit', async () => {
    uploadSucceeds('https://res.cloudinary.com/demo/a');

    await expect(
      service.uploadAvatar('user-1', file({ size: AVATAR_MAX_BYTES })),
    ).resolves.toBeDefined();
  });

  it('turns a Cloudinary error into a 500', async () => {
    mockUploadStream.mockImplementation(
      (_options: unknown, callback: (e: unknown, r: unknown) => void) => {
        const stream = new PassThrough();
        stream.on('finish', () => callback(new Error('boom'), undefined));
        stream.resume();
        return stream;
      },
    );

    await expect(
      service.uploadAvatar('user-1', file()),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('turns a response without secure_url into a 500', async () => {
    mockUploadStream.mockImplementation(
      (_options: unknown, callback: (e: unknown, r: unknown) => void) => {
        const stream = new PassThrough();
        stream.on('finish', () => callback(undefined, {}));
        stream.resume();
        return stream;
      },
    );

    await expect(
      service.uploadAvatar('user-1', file()),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
