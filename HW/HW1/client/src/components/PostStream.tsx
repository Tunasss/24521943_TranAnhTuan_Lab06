import type { OptimisticPost } from '../types/post';
import { EvidencePostCard } from './EvidencePostCard';

export interface PostStreamProps {
  posts: readonly OptimisticPost[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function PostStream({ posts, loading, error, onRetry }: PostStreamProps) {
  if (loading) {
    return (
      <section className="panel" aria-labelledby="feed-heading">
        <h2 id="feed-heading">Verified Evidence Stream</h2>
        <p className="state-banner" role="status" aria-live="polite">
          Loading latest community evidence posts...
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="panel" aria-labelledby="feed-heading">
        <h2 id="feed-heading">Verified Evidence Stream</h2>
        <div className="alert-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            Retry loading feed
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel" aria-labelledby="feed-heading">
      <div className="section-heading-row">
        <div>
          <h2 id="feed-heading">Verified Evidence Stream</h2>
          <p className="muted-note">
            Showing {posts.length} validated post{posts.length === 1 ? '' : 's'} · Delta-synced via Pusher without full-feed refetch.
          </p>
        </div>
      </div>

      {posts.length === 0 ? (
        <p className="state-banner">
          No evidence posts yet. Sign in and upload the first verified media item above.
        </p>
      ) : (
        <div className="feed-grid">
          {posts.map((post, index) => (
            <EvidencePostCard key={post._id} post={post} isFirst={index === 0} />
          ))}
        </div>
      )}
    </section>
  );
}
