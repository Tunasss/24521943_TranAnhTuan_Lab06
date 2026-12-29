import { useCallback, useEffect, useOptimistic, useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { EvidenceUploadForm } from './components/EvidenceUploadForm';
import { PostStream } from './components/PostStream';
import { StoriesStrip } from './components/StoriesStrip';
import {
  FALLBACK_ILLUSTRATIVE_POSTS,
  ILLUSTRATIVE_STORIES,
} from './data/fixtures';
import { mergePost, usePusherDelta } from './hooks/usePusherDelta';
import {
  signOutUser,
  subscribeAuthState,
  type SessionUser,
} from './lib/firebase';
import {
  PostsResponseSchema,
  type OptimisticPost,
  type Post,
} from './types/post';

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [optimisticPosts, addOptimisticPost] = useOptimistic<
    OptimisticPost[],
    OptimisticPost
  >(posts, (current, incoming) => {
    const exists = current.some(
      (item) =>
        item._id === incoming._id ||
        item.clientRequestId === incoming.clientRequestId,
    );
    return exists ? current : [incoming, ...current];
  });

  // Subscribe to Firebase Auth state ONCE with an empty dependency array (zero keystroke resubscription).
  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextUser) => {
      setUser(nextUser);
    });
    return unsubscribe;
  }, []);

  const loadFeed = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/v2/posts', { signal });
      if (!response.ok) {
        throw new Error(`Feed request failed with HTTP ${response.status}.`);
      }
      const json: unknown = await response.json();
      const parsed = PostsResponseSchema.parse(json);
      setPosts(parsed);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // When running standalone preview without the Express backend, display clearly labeled fixtures.
      if (err instanceof TypeError) {
        setPosts([...FALLBACK_ILLUSTRATIVE_POSTS]);
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load evidence feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadFeed(controller.signal);
    return () => controller.abort();
  }, [loadFeed]);

  const handleDeltaPost = useCallback((incoming: Post) => {
    setPosts((prev) => mergePost(prev, incoming));
  }, []);

  usePusherDelta(handleDeltaPost, true);

  const visiblePosts =
    selectedStoryId === null
      ? optimisticPosts
      : optimisticPosts.filter((post) => {
          const story = ILLUSTRATIVE_STORIES.find((s) => s.id === selectedStoryId);
          if (!story) return true;
          const keyword = story.subject.split(' ')[0]?.toLowerCase() ?? '';
          return (
            post.caption.toLowerCase().includes(keyword) ||
            post.username.toLowerCase().includes(keyword) ||
            optimisticPosts.length <= 2
          );
        });

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="top-bar">
        <div className="brand-block">
          <span className="eyebrow">UIT S3T LAB 06 · HOMEWORK 1</span>
          <h1>#JusticeForHimassTanVuu Media Social Platform</h1>
          <p className="subtitle">
            React 19 strict newsfeed with signed Cloudinary direct upload, Express 5 + Mongoose 8 backend, and Pusher delta sync.
          </p>
        </div>

        <div className="auth-controls">
          {user ? (
            <>
              <span className="user-pill" aria-label={`Signed in as ${user.displayName}`}>
                Signed in: <strong>{user.displayName}</strong>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void signOutUser()}
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAuthOpen(true)}
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main id="main-content" className="main-stack">
        <StoriesStrip
          stories={ILLUSTRATIVE_STORIES}
          selectedStoryId={selectedStoryId}
          onSelectStory={setSelectedStoryId}
        />

        <EvidenceUploadForm
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          onOptimisticInsert={addOptimisticPost}
          onPostCommitted={handleDeltaPost}
        />

        <PostStream
          posts={visiblePosts}
          loading={loading}
          error={error}
          onRetry={() => void loadFeed()}
        />
      </main>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
