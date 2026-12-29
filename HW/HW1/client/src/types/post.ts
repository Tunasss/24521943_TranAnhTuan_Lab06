import { z } from 'zod';

export const PostSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  username: z.string().min(1),
  caption: z.string().min(1).max(500),
  mediaUrl: z.url(),
  clientRequestId: z.string().min(1),
  createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof PostSchema>;

export const PostsResponseSchema = z.array(PostSchema);

export const SignResponseSchema = z.object({
  signature: z.string().min(1),
  timestamp: z.number().int().positive(),
  folder: z.string().min(1),
  allowedFormats: z.string().min(1),
  apiKey: z.string().min(1),
  cloudName: z.string().min(1),
});

export type SignResponse = z.infer<typeof SignResponseSchema>;

export const AuthCredentialsSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export type AuthCredentials = z.infer<typeof AuthCredentialsSchema>;

export interface StoryItem {
  id: string;
  code: string;
  subject: string;
  title: string;
  timestampLabel: string;
  summary: string;
  badge: string;
}

export interface OptimisticPost extends Post {
  pending?: boolean;
}
