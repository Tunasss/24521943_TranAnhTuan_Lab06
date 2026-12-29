import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { PostSchema, type Post } from '../types/post';

/**
 * Pure delta-merge helper: prepends an incoming post only if no existing post
 * shares either `_id` or `clientRequestId`.
 */
export function mergePost(existing: readonly Post[], incoming: Post): Post[] {
  const isDuplicate = existing.some(
    (item) =>
      item._id === incoming._id ||
      item.clientRequestId === incoming.clientRequestId,
  );
  if (isDuplicate) {
    return [...existing];
  }
  return [incoming, ...existing];
}

export function usePusherDelta(
  onIncomingPost: (post: Post) => void,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const key = import.meta.env.VITE_PUSHER_KEY as string | undefined;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER as string | undefined;
    if (!key || !cluster) {
      return;
    }

    const pusher = new Pusher(key, { cluster });
    const channel = pusher.subscribe('posts');

    channel.bind('inserted', (rawPayload: unknown) => {
      const parsed = PostSchema.safeParse(rawPayload);
      if (!parsed.success) {
        return;
      }
      onIncomingPost(parsed.data);
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe('posts');
      pusher.disconnect();
    };
  }, [enabled, onIncomingPost]);
}
