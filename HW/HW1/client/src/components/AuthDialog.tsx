import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  isFirebaseConfigured,
  registerWithEmail,
  signInWithEmail,
} from '../lib/firebase';
import { AuthCredentialsSchema } from '../types/post';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const emailId = useId();
  const passwordId = useId();
  const titleId = useId();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = AuthCredentialsSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(parsed.data.email, parsed.data.password);
      } else {
        await registerWithEmail(parsed.data.email, parsed.data.password);
      }
      setPassword('');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="auth-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-header">
        <h2 id={titleId}>
          {mode === 'signin' ? 'Sign In to Submit Evidence' : 'Create Reviewer Account'}
        </h2>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onClose}
          aria-label="Close authentication dialog"
        >
          Close
        </button>
      </div>

      <p className="muted-note">
        {isFirebaseConfigured
          ? 'Authenticated via Firebase v10+ Modular SDK.'
          : 'Local demo authentication active (configure VITE_FIREBASE_* in .env for live Firebase Auth).'}
      </p>

      <form onSubmit={handleSubmit} className="stack-form" noValidate>
        <div className="field-group">
          <label htmlFor={emailId}>Email address</label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="reporter@uit.edu.vn"
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor={passwordId}>Password (minimum 6 characters)</label>
          <input
            id={passwordId}
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />
        </div>

        {error && (
          <p className="alert-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Authenticating...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Register Account'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setMode((prev) => (prev === 'signin' ? 'register' : 'signin'));
              setError(null);
            }}
          >
            {mode === 'signin' ? 'Need an account?' : 'Have an account?'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
