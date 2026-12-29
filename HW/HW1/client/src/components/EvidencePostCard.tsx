import { useState } from 'react';
import type { OptimisticPost } from '../types/post';

export interface PostCardProps {
  post: OptimisticPost;
  isFirst?: boolean;
}

export function EvidencePostCard({ post, isFirst = false }: PostCardProps) {
  const [liked, setLiked] = useState(false);
  const [verified, setVerified] = useState(false);
  const [shared, setShared] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const formattedDate = new Date(post.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  function handleLike() {
    setLiked((prev) => {
      const next = !prev;
      setStatusMessage(next ? 'Marked evidence as endorsed.' : 'Removed endorsement.');
      return next;
    });
  }

  function handleVerify() {
    setVerified((prev) => {
      const next = !prev;
      setStatusMessage(
        next ? 'Marked evidence as verified.' : 'Cleared verification mark.',
      );
      return next;
    });
  }

  function handleShare() {
    setShared((prev) => {
      const next = !prev;
      setStatusMessage(
        next
          ? `Copied evidence reference ${post._id}.`
          : 'Cleared share highlight.',
      );
      return next;
    });
  }

  return (
    <article
      className={`evidence-card ${post.pending ? 'evidence-card--pending' : ''}`}
      aria-busy={post.pending ? 'true' : undefined}
    >
      <header className="evidence-card__header">
        <div>
          <h3 className="evidence-card__author">{post.username}</h3>
          <time className="evidence-card__time" dateTime={post.createdAt}>
            {formattedDate}
          </time>
        </div>
        <span
          className={`badge ${post.pending ? 'badge-warning' : 'badge-verified'}`}
        >
          {post.pending ? 'Uploading...' : 'Signed CDN'}
        </span>
      </header>

      <figure className="evidence-card__media">
        <img
          src={post.mediaUrl}
          alt={post.caption}
          width={800}
          height={450}
          loading={isFirst ? 'eager' : 'lazy'}
          fetchPriority={isFirst ? 'high' : undefined}
          className="media-preview"
        />
      </figure>

      <p className="evidence-card__caption">{post.caption}</p>

      <div className="evidence-card__actions" role="group" aria-label={`Actions for post by ${post.username}`}>
        <button
          type="button"
          className={`btn btn-action ${liked ? 'btn-action--active' : ''}`}
          aria-pressed={liked}
          aria-label={`${liked ? 'Liked (1)' : 'Like'} post by ${post.username}`}
          onClick={handleLike}
        >
          {liked ? 'Liked (1)' : 'Like'}
        </button>

        <button
          type="button"
          className={`btn btn-action ${verified ? 'btn-action--verified' : ''}`}
          aria-pressed={verified}
          aria-label={`${verified ? 'Evidence Verified' : 'Verify Evidence'} from ${post.username}`}
          onClick={handleVerify}
        >
          {verified ? 'Evidence Verified' : 'Verify Evidence'}
        </button>

        <button
          type="button"
          className={`btn btn-action ${shared ? 'btn-action--active' : ''}`}
          aria-pressed={shared}
          aria-label={`${shared ? 'Link Copied' : 'Share'} reference for ${post.username}`}
          onClick={handleShare}
        >
          {shared ? 'Link Copied' : 'Share'}
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {statusMessage}
      </p>
    </article>
  );
}
