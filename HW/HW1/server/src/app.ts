import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError, z } from 'zod';
import {
  createRequireAuth,
  type AuthLocals,
  type VerifyTokenFn,
} from './middleware/auth.js';
import {
  ALLOWED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  UploadValidationError,
  avatarMemoryUpload,
  isAllowedMimeType,
  validateMagicBytes,
} from './middleware/uploadGuard.js';
import { PostModel, type PostRecord } from './models/Post.js';

export interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  bytes: number;
  format?: string;
}

export interface CloudinaryAdapter {
  cloudName: string;
  apiKey: string;
  signUploadParams: (params: Record<string, string | number>) => string;
  getResource: (publicId: string) => Promise<CloudinaryResource>;
}

export interface PusherAdapter {
  trigger: (channel: string, event: string, payload: PostRecord) => Promise<void>;
}

export interface CreatePostInput {
  authorUid: string;
  username: string;
  caption: string;
  mediaUrl: string;
  clientRequestId: string;
}

export interface PostRepository {
  findLatest: (limit: number) => Promise<PostRecord[]>;
  findByClientRequestId: (clientRequestId: string) => Promise<PostRecord | null>;
  create: (input: CreatePostInput) => Promise<PostRecord>;
}

export interface AppDependencies {
  verifyToken: VerifyTokenFn;
  cloudinary: CloudinaryAdapter;
  pusher: PusherAdapter;
  postRepository?: PostRepository;
  clientOrigin?: string;
}

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}

const SignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_MIME_TYPES),
  size: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});

const CreatePostSchema = z.object({
  caption: z.string().trim().min(1, 'Caption is required.').max(500, 'Caption cannot exceed 500 characters.'),
  publicId: z.string().trim().min(1, 'Cloudinary publicId is required.'),
  clientRequestId: z.uuid('clientRequestId must be a valid UUID.'),
});

function serializeLeanPost(doc: {
  _id: { toString(): string } | string;
  authorUid: string;
  username: string;
  caption: string;
  mediaUrl: string;
  clientRequestId: string;
  createdAt: Date | string;
}): PostRecord {
  return {
    _id: typeof doc._id === 'string' ? doc._id : doc._id.toString(),
    authorUid: doc.authorUid,
    username: doc.username,
    caption: doc.caption,
    mediaUrl: doc.mediaUrl,
    clientRequestId: doc.clientRequestId,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
  };
}

export function createMongoosePostRepository(): PostRepository {
  return {
    async findLatest(limit: number): Promise<PostRecord[]> {
      const docs = await PostModel.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return docs.map((doc) => serializeLeanPost(doc));
    },
    async findByClientRequestId(clientRequestId: string): Promise<PostRecord | null> {
      const doc = await PostModel.findOne({ clientRequestId }).lean();
      return doc ? serializeLeanPost(doc) : null;
    },
    async create(input: CreatePostInput): Promise<PostRecord> {
      const created = await PostModel.create(input);
      return serializeLeanPost({
        _id: created._id,
        authorUid: created.authorUid,
        username: created.username,
        caption: created.caption,
        mediaUrl: created.mediaUrl,
        clientRequestId: created.clientRequestId,
        createdAt: created.createdAt,
      });
    },
  };
}

export function createApp(deps: AppDependencies) {
  const app = express();
  const postRepo = deps.postRepository ?? createMongoosePostRepository();
  const requireAuth = createRequireAuth(deps.verifyToken);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: deps.clientOrigin ?? 'http://localhost:5173',
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/v2/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'lab06-hw1-media-api' });
  });

  app.get('/api/v2/posts', async (_req: Request, res: Response) => {
    const posts = await postRepo.findLatest(20);
    res.json(posts);
  });

  app.post(
    '/api/v2/media/sign',
    requireAuth,
    async (req: Request, res: Response<unknown, AuthLocals>) => {
      const user = res.locals.user;
      if (!user) {
        throw new HttpError(401, 'Unauthorized.');
      }

      // Validate MIME type and byte ceiling with Zod; throws ZodError mapped to 400.
      SignRequestSchema.parse(req.body);

      const timestamp = Math.floor(Date.now() / 1000);
      const folder = `evidence-feed/${user.uid}`;
      const allowedFormats = 'jpg,png,webp';

      const signature = deps.cloudinary.signUploadParams({
        timestamp,
        folder,
        allowed_formats: allowedFormats,
      });

      res.json({
        signature,
        timestamp,
        folder,
        allowedFormats,
        apiKey: deps.cloudinary.apiKey,
        cloudName: deps.cloudinary.cloudName,
      });
    },
  );

  app.post(
    '/api/v2/posts',
    requireAuth,
    async (req: Request, res: Response<unknown, AuthLocals>) => {
      const user = res.locals.user;
      if (!user) {
        throw new HttpError(401, 'Unauthorized.');
      }

      const { caption, publicId, clientRequestId } = CreatePostSchema.parse(req.body);

      const expectedPrefix = `evidence-feed/${user.uid}/`;
      if (!publicId.startsWith(expectedPrefix) || publicId.includes('..')) {
        throw new HttpError(403, 'Asset publicId is outside your authorized upload folder.');
      }

      const existing = await postRepo.findByClientRequestId(clientRequestId);
      if (existing) {
        if (existing.authorUid !== user.uid) {
          throw new HttpError(409, 'clientRequestId already belongs to another user.');
        }
        res.status(200).json(existing);
        return;
      }

      const asset = await deps.cloudinary.getResource(publicId);
      if (!asset || typeof asset.secure_url !== 'string' || asset.secure_url.length === 0) {
        throw new HttpError(400, 'Uploaded asset could not be verified on cloud storage.');
      }
      if (asset.bytes > MAX_UPLOAD_BYTES) {
        throw new HttpError(400, 'Uploaded asset exceeds the 5 MB server-verified limit.');
      }

      const created = await postRepo.create({
        authorUid: user.uid,
        username: user.username,
        caption,
        mediaUrl: asset.secure_url,
        clientRequestId,
      });

      await deps.pusher.trigger('posts', 'inserted', created);
      res.status(201).json(created);
    },
  );

  app.post(
    '/api/v2/avatars/verify',
    requireAuth,
    avatarMemoryUpload.single('avatar'),
    async (req: Request, res: Response) => {
      const file = req.file;
      if (!file) {
        throw new HttpError(400, 'Avatar file is required.');
      }
      if (!isAllowedMimeType(file.mimetype)) {
        throw new HttpError(400, 'Unsupported MIME type.');
      }
      if (!validateMagicBytes(file.buffer, file.mimetype)) {
        throw new HttpError(400, 'Binary magic bytes do not match declared image MIME type.');
      }
      res.status(200).json({
        verified: true,
        mimeType: file.mimetype,
        bytes: file.size,
      });
    },
  );

  // Centralized Express 5 error middleware (handles rejected async promises automatically).
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'Validation failed.',
        issues: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload limit error: ${err.message}` });
      return;
    }

    if (err instanceof UploadValidationError) {
      res.status(err.status).json({ error: err.message });
      return;
    }

    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }

    console.error('[server-error]', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
