import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import streamifier from 'streamifier';

/** Largest avatar the API accepts, in bytes. */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_FOLDER = 'quiz-app/avatars';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  /**
   * Uploads a user's avatar and returns its secure URL.
   *
   * One fixed public id per user with `overwrite`, so replacing the photo
   * replaces the Cloudinary asset instead of leaving the old one orphaned.
   */
  async uploadAvatar(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<string> {
    if (!file) {
      throw new BadRequestException('An image file is required');
    }
    if (!AVATAR_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('The image must be JPEG, PNG or WebP');
    }
    if (file.size > AVATAR_MAX_BYTES) {
      throw new BadRequestException('The image must be 2 MB or smaller');
    }

    try {
      const result = await new Promise<UploadApiResponse | undefined>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: AVATAR_FOLDER,
              public_id: userId,
              overwrite: true,
              invalidate: true,
              resource_type: 'image',
            },
            (error, response) => (error ? reject(error) : resolve(response)),
          );
          streamifier.createReadStream(file.buffer).pipe(stream);
        },
      );

      if (!result?.secure_url) {
        throw new Error('Cloudinary returned no secure_url');
      }
      return result.secure_url;
    } catch (error) {
      this.logger.error(
        `Avatar upload failed: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw new InternalServerErrorException('Could not upload the image');
    }
  }
}
