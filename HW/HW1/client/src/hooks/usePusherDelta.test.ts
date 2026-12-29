import { describe, expect, it } from 'vitest';
import { mergePost } from './usePusherDelta';
import { PostSchema, type Post } from '../types/post';

const basePost: Post = {
  _id: 'post-1',
  authorUid: 'uid-1',
  username: 'AnalystOne',
  caption: 'Illustrative fixture: Initial dossier evidence',
  mediaUrl: 'https://res.cloudinary.com/demo/image/upload/v1/sample1.webp',
  clientRequestId: '11111111-1111-4111-8111-111111111111',
  createdAt: '2026-12-29T10:00:00.000Z',
};

describe('mergePost and PostSchema', () => {
  it('prepends a novel post without mutating the original array', () => {
    const incoming: Post = {
      ...basePost,
      _id: 'post-2',
      clientRequestId: '22222222-2222-4222-8222-222222222222',
      caption: 'Illustrative fixture: Newer evidence post',
    };
    const original = [basePost];
    const next = mergePost(original, incoming);

    expect(next).toHaveLength(2);
    expect(next[0]?._id).toBe('post-2');
    expect(next[1]?._id).toBe('post-1');
    expect(original).toHaveLength(1);
  });

  it('deduplicates when an incoming post has the same _id', () => {
    const duplicateById: Post = {
      ...basePost,
      clientRequestId: '33333333-3333-4333-8333-333333333333',
    };
    const next = mergePost([basePost], duplicateById);
    expect(next).toHaveLength(1);
    expect(next[0]?._id).toBe('post-1');
  });

  it('deduplicates when an incoming Pusher event matches an optimistic clientRequestId', () => {
    const duplicateByRequestId: Post = {
      ...basePost,
      _id: 'server-assigned-id-99',
    };
    const next = mergePost([basePost], duplicateByRequestId);
    expect(next).toHaveLength(1);
  });

  it('validates valid post payloads with PostSchema and rejects invalid URLs', () => {
    expect(PostSchema.safeParse(basePost).success).toBe(true);
    expect(
      PostSchema.safeParse({
        ...basePost,
        mediaUrl: 'not-a-valid-url',
      }).success,
    ).toBe(false);
  });
});
