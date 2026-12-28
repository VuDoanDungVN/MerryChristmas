import React, { useState } from 'react';
import { LogIn, LogOut, ArrowLeft } from 'lucide-react';
import { authErrorMessage } from '../lib/auth';

interface LoginViewProps {
  /** Signed in but no role in Firestore (users/{uid}.role). */
  noPermissionEmail?: string | null;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
}

/** Sign-in screen for staff. There is no sign-up: accounts are created by an admin in the Firebase Console. */
export function LoginView({ noPermissionEmail, onSignIn, onSignOut, onBack }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSignIn(email, password);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-5 text-slate-100"
      style={{ background: 'radial-gradient(ellipse at 50% 20%, #9b2423 0%, #5e1218 55%, #2c070c 100%)' }}
    >
      <div className="w-full max-w-sm rounded-3xl border border-amber-200/40 bg-slate-950/70 backdrop-blur p-7 shadow-2xl">
        <div className="text-center mb-5">
          <div className="text-4xl">🎍</div>
          <h1 className="font-display text-2xl font-semibold text-amber-200 mt-1">Happy New Year Wall</h1>
          <p className="text-xs text-slate-400 mt-1">管理者ログイン</p>
        </div>

        {noPermissionEmail ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-amber-200 font-semibold">この画面を開く権限がありません。</p>
            <p className="text-xs text-slate-400 break-all">
              {noPermissionEmail} には権限 (admin / manager) が設定されていません。管理者に連絡してください。
            </p>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="w-full min-h-[44px] rounded-full border border-slate-600 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" />
              ログアウト
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3.5">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">メールアドレス</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 px-3.5 text-sm outline-none focus:border-amber-200"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-300">パスワード</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-slate-900 border border-slate-700 px-3.5 text-sm outline-none focus:border-amber-200"
              />
            </label>
            {error && (
              <p className="text-xs font-medium text-red-300" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-full bg-amber-200 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              <LogIn className="w-4 h-4" />
              {busy ? 'ログイン中…' : 'ログイン'}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onBack}
          className="mt-5 mx-auto flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          メイン画面に戻る
        </button>
      </div>
    </div>
  );
}
