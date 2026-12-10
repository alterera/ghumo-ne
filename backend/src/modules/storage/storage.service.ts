import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

/** Keys are random and never reused, so browsers and the CDN may cache them forever. */
export const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

export type StorageDriver = 'local' | 'r2';

export interface R2Settings {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Shared by the API and the one-off migration script. */
export function createR2Client(s: R2Settings): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: s.endpoint,
    credentials: {
      accessKeyId: s.accessKeyId,
      secretAccessKey: s.secretAccessKey,
    },
    maxAttempts: 3,
  });
}

export function joinUrl(base: string, key: string): string {
  return `${base.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
}

/**
 * Stores media files. Production uses Cloudflare R2 (public reads through the bucket's
 * custom domain); development can use the local disk so no Cloudflare credentials are needed.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly driver: StorageDriver;
  private readonly client?: S3Client;

  constructor(private readonly config: ConfigService) {
    this.driver = config.get<StorageDriver>('STORAGE_DRIVER', 'local');
    if (this.driver === 'r2') {
      this.client = createR2Client({
        endpoint: config.getOrThrow<string>('R2_ENDPOINT'),
        accessKeyId: config.getOrThrow<string>('R2_ACCESS_KEY_ID'),
        secretAccessKey: config.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
      });
    }
  }

  /**
   * Saves `body` under `key` (e.g. `uploads/2026/12/<uuid>.webp`) and returns its public URL.
   */
  async put(key: string, body: Buffer, contentType: string): Promise<string> {
    if (this.driver === 'r2') {
      try {
        await this.client!.send(
          new PutObjectCommand({
            Bucket: this.config.getOrThrow<string>('R2_BUCKET'),
            Key: key,
            Body: body,
            ContentType: contentType,
            CacheControl: IMMUTABLE_CACHE,
          }),
        );
      } catch (err) {
        this.logger.error(
          `R2 upload failed for ${key}: ${(err as Error).message}`,
        );
        throw new ServiceUnavailableException(
          'Upload failed. Please try again.',
        );
      }
      return joinUrl(this.config.getOrThrow<string>('R2_PUBLIC_BASE_URL'), key);
    }

    // Local disk: UPLOADS_DIR mirrors everything after the leading "uploads/".
    const relative = key.replace(/^uploads\//, '');
    const file = resolve(
      this.config.getOrThrow<string>('UPLOADS_DIR'),
      relative,
    );
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, body, { flag: 'wx' });
    return joinUrl(
      this.config.getOrThrow<string>('UPLOADS_PUBLIC_URL'),
      relative,
    );
  }
}
