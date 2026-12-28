import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { switchAuth, switchDb } from './shellFirebase';
import { EVENTS, isEventId, type EventId } from './events';
import './shell.css';

/**
 * `/?mode=event` — the one place where an admin chooses which event every screen shows.
 * Signs in with the Merry Christmas admin account (that project owns the switch).
 */
export default function EventSwitchPage() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [active, setActive] = useState<EventId | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(switchAuth, (u) => {
        setUser(u);
        setReady(true);
      }),
    [],
  );

  useEffect(() => {
    if (!user) {
      setIsAdmin(null);
      return;
    }
    getDoc(doc(switchDb, 'users', user.uid))
      .then((s) => setIsAdmin(s.exists() && s.data()?.role === 'admin'))
      .catch(() => setIsAdmin(false));
  }, [user]);

  useEffect(
    () =>
      onSnapshot(
        doc(switchDb, 'meta', 'event'),
        (s) => setActive(isEventId(s.data()?.active) ? (s.data()!.active as EventId) : 'christmas'),
        () => setActive(null),
      ),
    [],
  );

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await signInWithEmailAndPassword(switchAuth, email.trim(), password);
    } catch {
      setMsg('ログインできませんでした。メールアドレスとパスワードを確認してください。');
    } finally {
      setBusy(false);
    }
  };

  const choose = async (id: EventId) => {
    if (id === active) return;
    setBusy(true);
    setMsg(null);
    try {
      await setDoc(doc(switchDb, 'meta', 'event'), { active: id, updatedAt: serverTimestamp() });
      setMsg(`「${EVENTS[id].name}」に切り替えました。開いている全ての画面が数秒で切り替わります。`);
    } catch (err) {
      const code = (err as { code?: string; message?: string })?.code ?? (err as Error)?.message ?? '';
      console.error('event switch failed', err);
      setMsg(`切り替えに失敗しました。管理者アカウントか、Firestore ルールの公開を確認してください。(${code})`);
    } finally {
      setBusy(false);
    }
  };

  const card = 'rounded-2xl border border-slate-700 bg-slate-900/80 p-5';
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-4">
        <div className="text-center">
          <h1 className="text-xl font-bold">イベント切替</h1>
          <p className="text-xs text-slate-400 mt-1">ここで選んだイベントが、メイン画面・投稿画面・投票画面のすべてに反映されます。</p>
        </div>

        {!ready ? (
          <p className="text-center text-sm text-slate-400">読み込み中...</p>
        ) : !user ? (
          <form onSubmit={login} className={`${card} space-y-3`}>
            <p className="text-sm text-slate-300">Merry Christmas の管理者アカウントでログインしてください。</p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="メールアドレス"
              autoComplete="username"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="パスワード"
              autoComplete="current-password"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              required
            />
            <button disabled={busy} className="w-full rounded-lg bg-amber-300 text-slate-900 font-semibold py-2 text-sm cursor-pointer disabled:opacity-50">
              ログイン
            </button>
          </form>
        ) : isAdmin === null ? (
          <p className="text-center text-sm text-slate-400">権限を確認中...</p>
        ) : !isAdmin ? (
          <div className={`${card} text-center space-y-3`}>
            <p className="text-sm text-slate-300">このアカウントには切り替えの権限がありません (admin のみ)。</p>
            <button onClick={() => signOut(switchAuth)} className="text-xs underline text-slate-400 cursor-pointer">
              ログアウト
            </button>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              {(Object.keys(EVENTS) as EventId[]).map((id) => {
                const e = EVENTS[id];
                const on = active === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy || on}
                    onClick={() => choose(id)}
                    className={`text-left rounded-2xl border-2 p-5 transition cursor-pointer disabled:cursor-default ${
                      on ? 'bg-slate-800' : 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-700'
                    }`}
                    style={{ borderColor: on ? e.accent : undefined }}
                  >
                    <div className="text-4xl">{e.emoji}</div>
                    <div className="mt-2 font-bold text-lg">{e.name}</div>
                    <div className="text-xs text-slate-400">{e.sub}</div>
                    <div className="mt-3 text-xs font-semibold" style={{ color: on ? e.accent : '#94a3b8' }}>
                      {on ? '● 表示中' : 'このイベントに切り替える'}
                    </div>
                  </button>
                );
              })}
            </div>
            {msg && <p className="text-center text-sm text-amber-200">{msg}</p>}
            <div className={`${card} text-xs text-slate-400 space-y-1.5`}>
              <p className="text-slate-300 font-medium">管理画面を開く (表示中のイベントとは別に設定できます)</p>
              <p>
                <a className="underline text-amber-200" href="/?event=christmas&mode=admin">🎄 Merry Christmas の管理画面</a>
              </p>
              <p>
                <a className="underline text-amber-200" href="/?event=newyear&mode=admin">🎍 Happy New Year の管理画面</a>
              </p>
            </div>
            <div className="text-center">
              <button onClick={() => signOut(switchAuth)} className="text-xs underline text-slate-500 cursor-pointer">
                ログアウト
              </button>
            </div>
          </>
        )}
        {user && isAdmin === false ? null : msg && !user ? <p className="text-center text-sm text-red-300">{msg}</p> : null}
        <p className="text-center text-[11px] text-slate-600">
          <a href="/" className="underline">メイン画面へ</a>
        </p>
      </div>
    </div>
  );
}
