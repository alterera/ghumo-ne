import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IMMUTABLE_CACHE, StorageService } from './storage.service.js';

function configOf(values: Record<string, string>): ConfigService {
  const get = (k: string, fallback?: unknown) => values[k] ?? fallback;
  const getOrThrow = (k: string) => {
    if (!(k in values)) throw new Error(`missing ${k}`);
    return values[k];
  };
  return { get, getOrThrow } as unknown as ConfigService;
}

const r2Env = {
  STORAGE_DRIVER: 'r2',
  R2_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
  R2_ACCESS_KEY_ID: 'key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'bucket',
  R2_PUBLIC_BASE_URL: 'https://assets.example.com/',
};

describe('StorageService (r2)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('puts the object with type and immutable caching, and returns its public URL', async () => {
    const send = vi
      .spyOn(S3Client.prototype, 'send')
      .mockResolvedValue({} as never);
    const storage = new StorageService(configOf(r2Env));

    const url = await storage.put(
      'uploads/2026/12/abc.webp',
      Buffer.from('x'),
      'image/webp',
    );

    expect(url).toBe('https://assets.example.com/uploads/2026/12/abc.webp');
    const command = send.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({
      Bucket: 'bucket',
      Key: 'uploads/2026/12/abc.webp',
      ContentType: 'image/webp',
      CacheControl: IMMUTABLE_CACHE,
    });
  });

  it('reports R2 failures as 503', async () => {
    vi.spyOn(S3Client.prototype, 'send').mockRejectedValue(
      new Error('network down') as never,
    );
    const storage = new StorageService(configOf(r2Env));
    await expect(
      storage.put('uploads/a.png', Buffer.from('x'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

describe('StorageService (local)', () => {
  it('writes under UPLOADS_DIR and returns the public URL', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'storage-'));
    try {
      const storage = new StorageService(
        configOf({
          UPLOADS_DIR: dir,
          UPLOADS_PUBLIC_URL: 'http://localhost:4000/uploads',
        }),
      );
      const url = await storage.put(
        'uploads/2026/12/abc.png',
        Buffer.from('hello'),
        'image/png',
      );
      expect(url).toBe('http://localhost:4000/uploads/2026/12/abc.png');
      expect(await readFile(join(dir, '2026/12/abc.png'), 'utf8')).toBe(
        'hello',
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
