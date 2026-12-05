import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Roles } from '../../common/decorators/roles.decorator.js';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

/** Checks the file's real signature, not just the client-supplied MIME type. */
function sniffImage(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
    return 'image/jpeg';
  if (
    buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'image/png';
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp';
  if (buf.toString('ascii', 4, 12) === 'ftypavif') return 'image/avif';
  return null;
}

@ApiTags('admin / uploads')
@ApiBearerAuth()
@Roles('ADMIN', 'STAFF')
@Controller('admin/uploads')
export class UploadsController {
  constructor(private readonly config: ConfigService) {}

  @Post('images')
  @ApiOperation({
    summary: 'Upload a trip or destination image (JPEG, PNG, WebP, AVIF)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    }),
  )
  async uploadImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file)
      throw new BadRequestException('Attach an image in the "file" field.');
    const maxBytes = this.config.get<number>(
      'UPLOADS_MAX_BYTES',
      8 * 1024 * 1024,
    );
    if (file.size > maxBytes)
      throw new BadRequestException('Image is too large.');

    const mime = sniffImage(file.buffer);
    if (!mime)
      throw new BadRequestException(
        'Only JPEG, PNG, WebP or AVIF images are allowed.',
      );

    const now = new Date();
    const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const name = `${randomUUID()}.${EXTENSIONS[mime]}`;
    const dir = resolve(this.config.getOrThrow<string>('UPLOADS_DIR'), folder);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), file.buffer, { flag: 'wx' });

    const base = this.config
      .getOrThrow<string>('UPLOADS_PUBLIC_URL')
      .replace(/\/$/, '');
    return {
      data: {
        url: `${base}/${folder}/${name}`,
        contentType: mime,
        size: file.size,
      },
    };
  }
}
