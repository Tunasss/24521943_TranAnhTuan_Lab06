import type { StoryItem } from '../types/post';

export interface StoryProps {
  stories: readonly StoryItem[];
  selectedStoryId: string | null;
  onSelectStory: (storyId: string | null) => void;
}

export function StoriesStrip({
  stories,
  selectedStoryId,
  onSelectStory,
}: StoryProps) {
  const activeStory = stories.find((story) => story.id === selectedStoryId) ?? null;

  return (
    <section
      className="panel stories-section"
      aria-labelledby="stories-heading"
    >
      <div className="section-heading-row">
        <div>
          <h2 id="stories-heading">Incident Dossier Stories</h2>
          <p className="muted-note">
            Illustrative fictional incident logs for #JusticeForHimassTanVuu · Tab or scroll horizontally.
          </p>
        </div>
        {selectedStoryId !== null && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onSelectStory(null)}
          >
            Clear story filter
          </button>
        )}
      </div>

      <div
        className="stories-track"
        role="list"
        aria-label="Illustrative incident stories"
      >
        {stories.map((story) => {
          const isSelected = story.id === selectedStoryId;
          return (
            <div key={story.id} role="listitem" className="story-slot">
              <button
                type="button"
                className={`story-card ${isSelected ? 'story-card--selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => onSelectStory(isSelected ? null : story.id)}
              >
                <span className="story-meta">
                  <span className="badge badge-info">{story.code}</span>
                  <span className="story-time">{story.timestampLabel}</span>
                </span>
                <span className="story-subject">{story.subject}</span>
                <span className="story-title">{story.title}</span>
                <span className="badge badge-subtle">{story.badge}</span>
              </button>
            </div>
          );
        })}
      </div>

      {activeStory && (
        <div className="story-detail" role="status" aria-live="polite">
          <strong>
            {activeStory.code} · {activeStory.subject}:
          </strong>{' '}
          {activeStory.summary}
        </div>
      )}
    </section>
  );
}
