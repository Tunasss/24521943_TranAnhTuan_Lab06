import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';

export interface SessionUser {
  uid: string;
  email: string;
  displayName: string;
  getIdToken: () => Promise<string>;
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

let cachedAuth: Auth | null = null;

function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured) {
    return null;
  }
  if (!cachedAuth) {
    const app: FirebaseApp =
      getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
}

function mapFirebaseUser(user: User): SessionUser {
  const email = user.email ?? 'member@uit.edu.vn';
  return {
    uid: user.uid,
    email,
    displayName: user.displayName ?? email.split('@')[0] ?? user.uid,
    getIdToken: () => user.getIdToken(),
  };
}

// Local demo listener registry used only when Firebase env vars are not configured.
const demoListeners = new Set<(user: SessionUser | null) => void>();
let demoCurrentUser: SessionUser | null = null;

function notifyDemoListeners(): void {
  for (const listener of demoListeners) {
    listener(demoCurrentUser);
  }
}

export function subscribeAuthState(
  onUserChange: (user: SessionUser | null) => void,
): () => void {
  const auth = getFirebaseAuth();
  if (auth) {
    return onAuthStateChanged(auth, (firebaseUser) => {
      onUserChange(firebaseUser ? mapFirebaseUser(firebaseUser) : null);
    });
  }

  demoListeners.add(onUserChange);
  onUserChange(demoCurrentUser);
  return () => {
    demoListeners.delete(onUserChange);
  };
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<SessionUser> {
  const auth = getFirebaseAuth();
  if (auth) {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return mapFirebaseUser(credential.user);
  }

  const normalizedName = email.split('@')[0] ?? 'reviewer';
  demoCurrentUser = {
    uid: `demo-${normalizedName.replace(/[^a-zA-Z0-9_-]/g, '') || 'user'}`,
    email,
    displayName: normalizedName,
    getIdToken: async () => `demo-bearer-token-${normalizedName}`,
  };
  notifyDemoListeners();
  return demoCurrentUser;
}

export async function registerWithEmail(
  email: string,
  password: string,
): Promise<SessionUser> {
  const auth = getFirebaseAuth();
  if (auth) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    return mapFirebaseUser(credential.user);
  }
  return signInWithEmail(email, password);
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth) {
    await signOut(auth);
    return;
  }
  demoCurrentUser = null;
  notifyDemoListeners();
}
