import { startTransition, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { SessionUser } from '../lib/firebase';
import {
  PostSchema,
  SignResponseSchema,
  type OptimisticPost,
  type Post,
} from '../types/post';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface EvidenceUploadFormProps {
  user: SessionUser | null;
  onOpenAuth: () => void;
  onOptimisticInsert: (post: OptimisticPost) => void;
  onPostCommitted: (post: Post) => void;
}

interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
}

function uploadDirectToCloudinary(
  uploadUrl: string,
  formData: FormData,
  onProgress: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    // Do NOT set Content-Type manually so the browser computes the multipart boundary.

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as Partial<CloudinaryUploadResult>;
          if (typeof parsed.public_id === 'string' && typeof parsed.secure_url === 'string') {
            resolve({ public_id: parsed.public_id, secure_url: parsed.secure_url });
            return;
          }
          reject(new Error('Cloud storage returned an unexpected response payload.'));
        } catch {
          reject(new Error('Could not parse cloud storage response JSON.'));
        }
      } else {
        reject(new Error(`Direct cloud upload failed with HTTP ${xhr.status}.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during direct cloud upload. Check your connection.'));
    };

    xhr.send(formData);
  });
}

export function EvidenceUploadForm({
  user,
  onOpenAuth,
  onOptimisticInsert,
  onPostCommitted,
}: EvidenceUploadFormProps) {
  const captionId = useId();
  const fileId = useId();
  const progressId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  function validateFile(file: File): string | null {
    if (!ALLOWED_TYPES.has(file.type)) {
      return `Unsupported file type "${file.type || 'unknown'}". Allowed formats: JPEG, PNG, or WebP.`;
    }
    if (file.size > MAX_FILE_BYTES) {
      return `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 5 MB limit.`;
    }
    return null;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setSuccessNote(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validationError = validateFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setSelectedFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessNote(null);

    if (!user) {
      setError('Sign in first to request a signed upload token.');
      return;
    }

    const trimmedCaption = caption.trim();
    if (trimmedCaption.length === 0) {
      setError('Enter an evidence caption before uploading.');
      return;
    }
    if (!selectedFile) {
      setError('Select a JPEG, PNG, or WebP image (max 5 MB).');
      return;
    }

    const fileError = validateFile(selectedFile);
    if (fileError) {
      setError(fileError);
      return;
    }

    const clientRequestId = crypto.randomUUID();
    const previewUrl = URL.createObjectURL(selectedFile);

    setUploading(true);
    setProgress(5);

    startTransition(async () => {
      onOptimisticInsert({
        _id: `optimistic-${clientRequestId}`,
        authorUid: user.uid,
        username: user.displayName,
        caption: trimmedCaption,
        mediaUrl: previewUrl,
        clientRequestId,
        createdAt: new Date().toISOString(),
        pending: true,
      });

      try {
        const idToken = await user.getIdToken();

        const signRes = await fetch('/api/v2/media/sign', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            mimeType: selectedFile.type,
            size: selectedFile.size,
          }),
        });

        if (!signRes.ok) {
          const failure = (await signRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(failure.error ?? `Signing request failed (HTTP ${signRes.status}).`);
        }

        const signed = SignResponseSchema.parse(await signRes.json());
        setProgress(20);

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('api_key', signed.apiKey);
        formData.append('timestamp', String(signed.timestamp));
        formData.append('signature', signed.signature);
        formData.append('folder', signed.folder);
        formData.append('allowed_formats', signed.allowedFormats);

        const cloudUrl = `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`;
        const uploaded = await uploadDirectToCloudinary(cloudUrl, formData, (pct) => {
          setProgress(Math.max(20, Math.min(90, pct)));
        });

        const createRes = await fetch('/api/v2/posts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            caption: trimmedCaption,
            publicId: uploaded.public_id,
            clientRequestId,
          }),
        });

        if (!createRes.ok) {
          const failure = (await createRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(failure.error ?? `Post persistence failed (HTTP ${createRes.status}).`);
        }

        const committed = PostSchema.parse(await createRes.json());
        setProgress(100);
        onPostCommitted(committed);
        setCaption('');
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setSuccessNote('Evidence uploaded directly to Cloudinary and persisted to MongoDB.');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Upload failed unexpectedly.');
      } finally {
        URL.revokeObjectURL(previewUrl);
        setUploading(false);
      }
    });
  }

  return (
    <section className="panel upload-panel" aria-labelledby="upload-heading">
      <div className="section-heading-row">
        <div>
          <h2 id="upload-heading">Direct Signed Media Upload</h2>
          <p className="muted-note">
            Files upload directly to Cloudinary via native FormData &amp; XMLHttpRequest — zero binary payload touches Express RAM.
          </p>
        </div>
        {!user && (
          <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
            Sign In to Upload
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="upload-form" noValidate>
        <div className="field-group">
          <label htmlFor={captionId}>Evidence caption (max 500 characters)</label>
          <input
            id={captionId}
            type="text"
            maxLength={500}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Describe match frame, timestamp, or telemetry note..."
            disabled={uploading}
          />
        </div>

        <div className="field-group">
          <label htmlFor={fileId}>Evidence image (JPEG, PNG, or WebP, max 5 MB)</label>
          <input
            ref={fileInputRef}
            id={fileId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </div>

        {(uploading || progress > 0) && (
          <div className="progress-row">
            <label htmlFor={progressId}>Direct cloud upload progress: {progress}%</label>
            <progress id={progressId} max={100} value={progress} className="upload-progress">
              {progress}%
            </progress>
          </div>
        )}

        {error && (
          <p className="alert-error" role="alert">
            {error}
          </p>
        )}

        {successNote && (
          <p className="alert-success" role="status" aria-live="polite">
            {successNote}
          </p>
        )}

        <div className="upload-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={uploading || !user}
          >
            {uploading ? 'Uploading via Signed URL...' : 'Upload Verified Evidence'}
          </button>
        </div>
      </form>
    </section>
  );
}
