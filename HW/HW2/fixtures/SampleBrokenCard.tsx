export function SampleBrokenCard({ onVerify }: { onVerify: () => void }) {
  return (
    <article className="card">
      <img src="/assets/frame.png" />
      <div className="post__option" onClick={onVerify}>
        Verify Evidence
      </div>
      <button type="button"></button>
    </article>
  );
}
