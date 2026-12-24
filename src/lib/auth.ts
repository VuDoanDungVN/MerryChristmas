import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

/**
 * admin   = highest: everything (settings, icons, BGM, messages)
 * manager = below admin: sees the main screen's settings button and manages messages only
 */
export type Role = 'admin' | 'manager';

export interface AuthState {
  /** false until Firebase has told us whether someone is signed in (and which role they have). */
  ready: boolean;
  user: User | null;
  /** null = guest, or signed in without a role document. */
  role: Role | null;
  /** users/{uid}.name if set, else the account's display name / email. */
  name: string | null;
}

async function loadRole(user: User): Promise<{ role: Role | null; name: string | null }> {
  try {
    // users/{uid}.role is set by hand in the Firebase Console; the rules let a user read only their own document.
    const snap = await getDoc(doc(db, 'users', user.uid));
    const data = snap.exists() ? snap.data() : null;
    const role = data?.role;
    const name = typeof data?.name === 'string' && data.name.trim() ? data.name.trim() : null;
    return { role: role === 'admin' || role === 'manager' ? role : null, name };
  } catch (error) {
    console.warn('Could not read the role', error);
    return { role: null, name: null };
  }
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({ ready: false, user: null, role: null, name: null });

  useEffect(() => {
    let cancelled = false;
    const off = onAuthStateChanged(auth, (user) => {
      // Guests who only voted hold an anonymous Firebase identity; they are still guests here.
      if (!user || user.isAnonymous) {
        setState({ ready: true, user: null, role: null, name: null });
        return;
      }
      void loadRole(user).then(({ role, name }) => {
        if (!cancelled) setState({ ready: true, user, role, name: name ?? user.displayName ?? user.email });
      });
    });
    return () => {
      cancelled = true;
      off();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);
  const signOut = useCallback(async () => {
    await fbSignOut(auth);
  }, []);

  return { ...state, signIn, signOut };
}

/** Japanese message for a Firebase sign-in error. */
export function authErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'メールアドレスまたはパスワードが正しくありません。';
    case 'auth/too-many-requests':
      return '試行回数が多すぎます。しばらくしてからもう一度お試しください。';
    case 'auth/user-disabled':
      return 'このアカウントは無効になっています。';
    case 'auth/network-request-failed':
      return 'ネットワークに接続できません。';
    case 'auth/operation-not-allowed':
      return 'メール/パスワードのログインが有効になっていません (Firebase の設定を確認してください)。';
    default:
      return 'ログインできませんでした。時間をおいてもう一度お試しください。';
  }
}
