import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import Pusher from 'pusher';
import {
  createApp,
  type CloudinaryAdapter,
  type PostRepository,
  type PusherAdapter,
} from './app.js';
import { createFirebaseTokenVerifier } from './middleware/auth.js';
import type { PostRecord } from './models/Post.js';

function createCloudinaryAdapter(): CloudinaryAdapter {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? '';
  const apiKey = process.env.CLOUDINARY_API_KEY ?? '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET ?? '';

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  return {
    cloudName,
    apiKey,
    signUploadParams: (params) => {
      if (!apiSecret) {
        throw new Error('CLOUDINARY_API_SECRET is not configured.');
      }
      return cloudinary.utils.api_sign_request(params, apiSecret);
    },
    getResource: async (publicId: string) => {
      const resource = (await cloudinary.api.resource(publicId)) as {
        public_id: string;
        secure_url: string;
        bytes: number;
        format?: string;
      };
      return resource;
    },
  };
}

function createPusherAdapter(): PusherAdapter {
  const appId = process.env.PUSHER_APP_ID ?? '';
  const key = process.env.PUSHER_KEY ?? '';
  const secret = process.env.PUSHER_SECRET ?? '';
  const cluster = process.env.PUSHER_CLUSTER ?? '';

  if (!appId || !key || !secret || !cluster) {
    return {
      trigger: async () => {
        console.warn('[pusher] Credentials not set; skipping real-time broadcast.');
      },
    };
  }

  const client = new Pusher({ appId, key, secret, cluster, useTLS: true });
  return {
    trigger: async (channel: string, event: string, payload: PostRecord) => {
      await client.trigger(channel, event, payload);
    },
  };
}

function createInMemoryFallbackRepository(): PostRepository {
  const store: PostRecord[] = [];
  return {
    async findLatest(limit: number): Promise<PostRecord[]> {
      return [...store]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, limit);
    },
    async findByClientRequestId(clientRequestId: string): Promise<PostRecord | null> {
      return store.find((item) => item.clientRequestId === clientRequestId) ?? null;
    },
    async create(input): Promise<PostRecord> {
      const record: PostRecord = {
        _id: crypto.randomUUID(),
        ...input,
        createdAt: new Date().toISOString(),
      };
      store.unshift(record);
      return record;
    },
  };
}

async function bootstrap() {
  const port = Number(process.env.PORT ?? 4000);
  const mongoUri = process.env.MONGODB_URI;

  let postRepository: PostRepository | undefined;
  if (mongoUri && mongoUri.trim().length > 0) {
    await mongoose.connect(mongoUri);
    console.info('[mongodb] Connected via Mongoose 8.');
  } else {
    console.warn('[mongodb] MONGODB_URI not set; using in-memory repository fallback.');
    postRepository = createInMemoryFallbackRepository();
  }

  const app = createApp({
    verifyToken: createFirebaseTokenVerifier(process.env.FIREBASE_PROJECT_ID),
    cloudinary: createCloudinaryAdapter(),
    pusher: createPusherAdapter(),
    postRepository,
    clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  });

  app.listen(port, () => {
    console.info(`[server] Listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('[fatal]', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
