import { Module } from '@nestjs/common';
import { CloudinaryProvider } from './cloudinary.provider';
import { FilesService } from './files.service';

@Module({
  providers: [CloudinaryProvider, FilesService],
  exports: [FilesService],
})
export class FilesModule {}
