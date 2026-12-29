import type { NextFunction, Request, Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface AuthenticatedUser {
  uid: string;
  username: string;
  email?: string;
}

export type VerifyTokenFn = (idToken: string) => Promise<AuthenticatedUser>;

export interface AuthLocals {
  user?: AuthenticatedUser;
}

export function createFirebaseTokenVerifier(projectId?: string): VerifyTokenFn {
  return async (idToken: string): Promise<AuthenticatedUser> => {
    if (getApps().length === 0) {
      initializeApp(projectId ? { projectId } : {});
    }
    const decoded = await getAuth().verifyIdToken(idToken);
    const displayName =
      typeof decoded.name === 'string' && decoded.name.trim().length > 0
        ? decoded.name.trim()
        : typeof decoded.email === 'string' && decoded.email.includes('@')
          ? decoded.email.split('@')[0] ?? decoded.uid
          : decoded.uid;

    return {
      uid: decoded.uid,
      username: displayName,
      email: typeof decoded.email === 'string' ? decoded.email : undefined,
    };
  };
}

export function createRequireAuth(verifyToken: VerifyTokenFn) {
  return async (
    req: Request,
    res: Response<unknown, AuthLocals>,
    next: NextFunction,
  ): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length === 0) {
      res.status(401).json({ error: 'Empty Bearer token.' });
      return;
    }

    try {
      const user = await verifyToken(token);
      res.locals.user = user;
      next();
    } catch {
      res.status(401).json({ error: 'Unauthorized: token verification failed.' });
    }
  };
}
