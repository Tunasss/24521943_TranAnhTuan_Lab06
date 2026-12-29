import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import {
  createApp,
  type CloudinaryAdapter,
  type PostRepository,
  type PusherAdapter,
} from '../src/app.js';
import { validateMagicBytes } from '../src/middleware/uploadGuard.js';
import type { PostRecord } from '../src/models/Post.js';

const FAKE_SECRET = 'super-secret-cloudinary-key-do-not-leak';

function createTestHarness() {
  const posts: PostRecord[] = [
    {
      _id: 'post-older',
      authorUid: 'uid-seed',
      username: 'ObserverOne',
      caption: 'Illustrative fixture: Older match evidence entry',
      mediaUrl: 'https://res.cloudinary.com/demo/image/upload/v1/older.webp',
      clientRequestId: '00000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-28T10:00:00.000Z',
    },
    {
      _id: 'post-newer',
      authorUid: 'uid-seed',
      username: 'ObserverTwo',
      caption: 'Illustrative fixture: Newer match evidence entry',
      mediaUrl: 'https://res.cloudinary.com/demo/image/upload/v1/newer.webp',
      clientRequestId: '00000000-0000-4000-8000-000000000002',
      createdAt: '2026-12-29T10:00:00.000Z',
    },
  ];

  const postRepository: PostRepository = {
    async findLatest(limit: number) {
      return [...posts]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, limit);
    },
    async findByClientRequestId(clientRequestId: string) {
      return posts.find((p) => p.clientRequestId === clientRequestId) ?? null;
    },
    async create(input) {
      const created: PostRecord = {
        _id: `post-${posts.length + 1}`,
        ...input,
        createdAt: new Date().toISOString(),
      };
      posts.push(created);
      return created;
    },
  };

  const cloudinary: CloudinaryAdapter = {
    cloudName: 'uit-s3t-demo',
    apiKey: 'public-api-key-123',
    signUploadParams: (params) =>
      crypto
        .createHash('sha1')
        .update(`${JSON.stringify(params)}${FAKE_SECRET}`)
        .digest('hex'),
    getResource: vi.fn(async (publicId: string) => ({
      public_id: publicId,
      secure_url: `https://res.cloudinary.com/uit-s3t-demo/image/upload/${publicId}.webp`,
      bytes: 120_000,
      format: 'webp',
    })),
  };

  const pusher: PusherAdapter = {
    trigger: vi.fn(async () => undefined),
  };

  const verifyToken = vi.fn(async (token: string) => {
    if (token === 'valid-token-uid-42') {
      return { uid: 'uid-42', username: 'TuanReporter', email: 'tuan@uit.edu.vn' };
    }
    throw new Error('Invalid token');
  });

  const app = createApp({
    verifyToken,
    cloudinary,
    pusher,
    postRepository,
  });

  return { app, cloudinary, pusher, verifyToken };
}

describe('HW1 Media Social Platform API', () => {
  it('GET /api/v2/posts returns newest posts first', async () => {
    const { app } = createTestHarness();
    const res = await request(app).get('/api/v2/posts');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]._id).toBe('post-newer');
    expect(res.body[1]._id).toBe('post-older');
  });

  it('POST /api/v2/media/sign returns 401 without Bearer token', async () => {
    const { app } = createTestHarness();
    const res = await request(app)
      .post('/api/v2/media/sign')
      .send({ mimeType: 'image/webp', size: 1024 });

    expect(res.status).toBe(401);
  });

  it('POST /api/v2/media/sign returns 400 for disallowed image/gif MIME type', async () => {
    const { app } = createTestHarness();
    const res = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send({ mimeType: 'image/gif', size: 1024 });

    expect(res.status).toBe(400);
  });

  it('POST /api/v2/media/sign returns 400 for oversized payload (5242881 bytes)', async () => {
    const { app } = createTestHarness();
    const res = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send({ mimeType: 'image/png', size: 5_242_881 });

    expect(res.status).toBe(400);
  });

  it('POST /api/v2/media/sign returns 200 with valid signature and zero secret leakage', async () => {
    const { app } = createTestHarness();
    const res = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send({ mimeType: 'image/jpeg', size: 256_000 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      folder: 'evidence-feed/uid-42',
      allowedFormats: 'jpg,png,webp',
      apiKey: 'public-api-key-123',
      cloudName: 'uit-s3t-demo',
    });
    expect(typeof res.body.signature).toBe('string');
    expect(typeof res.body.timestamp).toBe('number');
    expect(JSON.stringify(res.body)).not.toContain(FAKE_SECRET);
  });

  it('POST /api/v2/posts rejects publicId outside the authenticated user folder', async () => {
    const { app } = createTestHarness();
    const res = await request(app)
      .post('/api/v2/posts')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send({
        caption: 'Attempting cross-folder reference',
        publicId: 'evidence-feed/other-user/frame-01',
        clientRequestId: '11111111-1111-4111-8111-111111111111',
      });

    expect(res.status).toBe(403);
  });

  it('POST /api/v2/posts rejects server-verified asset exceeding 5 MB', async () => {
    const { app, cloudinary } = createTestHarness();
    vi.mocked(cloudinary.getResource).mockResolvedValueOnce({
      public_id: 'evidence-feed/uid-42/huge-file',
      secure_url: 'https://res.cloudinary.com/uit-s3t-demo/image/upload/huge.png',
      bytes: 6_000_000,
    });

    const res = await request(app)
      .post('/api/v2/posts')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send({
        caption: 'Oversized asset spoofed at sign time',
        publicId: 'evidence-feed/uid-42/huge-file',
        clientRequestId: '22222222-2222-4222-8222-222222222222',
      });

    expect(res.status).toBe(400);
  });

  it('POST /api/v2/posts verifies asset, broadcasts Pusher delta once, and handles duplicate clientRequestId idempotently', async () => {
    const { app, pusher } = createTestHarness();
    const payload = {
      caption: 'Illustrative fixture: Frame 142 telemetry capture',
      publicId: 'evidence-feed/uid-42/frame-142',
      clientRequestId: '33333333-3333-4333-8333-333333333333',
    };

    const first = await request(app)
      .post('/api/v2/posts')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send(payload);

    expect(first.status).toBe(201);
    expect(first.body.authorUid).toBe('uid-42');
    expect(first.body.username).toBe('TuanReporter');
    expect(first.body.mediaUrl).toContain('evidence-feed/uid-42/frame-142');
    expect(pusher.trigger).toHaveBeenCalledTimes(1);
    expect(pusher.trigger).toHaveBeenCalledWith('posts', 'inserted', first.body);

    const duplicate = await request(app)
      .post('/api/v2/posts')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .send(payload);

    expect(duplicate.status).toBe(200);
    expect(duplicate.body._id).toBe(first.body._id);
    expect(pusher.trigger).toHaveBeenCalledTimes(1);
  });

  it('Multer >= 2.5.0 magic-byte validator rejects spoofed executable bytes masquerading as PNG', async () => {
    const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
    const spoofedExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0, 0, 0, 0, 0, 0]);

    expect(validateMagicBytes(validPng, 'image/png')).toBe(true);
    expect(validateMagicBytes(spoofedExe, 'image/png')).toBe(false);

    const { app } = createTestHarness();
    const rejected = await request(app)
      .post('/api/v2/avatars/verify')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .attach('avatar', Buffer.from(spoofedExe), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(rejected.status).toBe(400);

    const accepted = await request(app)
      .post('/api/v2/avatars/verify')
      .set('Authorization', 'Bearer valid-token-uid-42')
      .attach('avatar', Buffer.from(validPng), {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    expect(accepted.status).toBe(200);
    expect(accepted.body.verified).toBe(true);
  });
});
