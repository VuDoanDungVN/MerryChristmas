import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Music, Plus, Trash2 } from 'lucide-react';
import {
  addTrackByUrl,
  listTracks,
  moveTrack,
  MusicUrlError,
  onMusicChanged,
  removeTrack,
  type StoredTrack,
} from '../lib/musicLibrary';

export function MusicLibraryPanel() {
  const [tracks, setTracks] = useState<StoredTrack[]>([]);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => void listTracks().then((l) => alive && setTracks([...l]));
    refresh();
    const off = onMusicChanged(refresh);
    return () => {
      alive = false;
      off();
    };
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await addTrackByUrl(url, name);
      setUrl('');
      setName('');
      setNotice({ text: '曲を追加しました。メイン画面を開いているすべての端末で再生されます。', error: false });
    } catch (err) {
      setNotice({
        text: err instanceof MusicUrlError ? err.message : '追加できませんでした。権限と通信状況をご確認ください。',
        error: true,
      });
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch {
      setNotice({ text: '変更できませんでした。権限と通信状況をご確認ください。', error: true });
    }
  };

  return (
    <div className="pt-2 space-y-3">
      <div>
        <div className="text-sm font-medium text-slate-100 flex items-center gap-2">
          <Music className="w-4 h-4 text-amber-300" />
          BGMのリンクを追加（Suno など）
        </div>
        <div className="text-xs text-slate-400 mt-0.5">
          公開されている曲のリンクを貼ると、メイン画面を開いたすべての端末で上から順に自動再生され、最後まで流れたら最初に戻ってずっと繰り返します。曲がない場合は内蔵BGMを使います。
        </div>
      </div>

      <form onSubmit={add} className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://suno.com/song/…"
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
          aria-label="曲のリンク"
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="曲名（省略可）"
          className="sm:w-44 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
          aria-label="曲名"
        />
        <button
          type="submit"
          disabled={busy || !url.trim()}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-300 text-slate-950 text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {busy ? '確認中…' : '追加'}
        </button>
      </form>

      {notice && <p className={`text-xs ${notice.error ? 'text-red-300' : 'text-amber-200'}`}>{notice.text}</p>}

      {tracks.length === 0 ? (
        <p className="text-xs text-slate-500 py-3 text-center rounded-lg border border-dashed border-slate-800">
          まだ曲がありません。
        </p>
      ) : (
        <ol className="space-y-1.5">
          {tracks.map((t, i) => (
            <li
              key={t.id}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/50"
            >
              <span className="w-5 text-xs tabular-nums text-slate-500">{i + 1}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm text-slate-100 truncate">{t.name}</span>
                <a href={t.url} target="_blank" rel="noreferrer" className="block text-[11px] text-slate-500 truncate hover:text-slate-300">
                  {t.url}
                </a>
              </span>
              <button
                type="button"
                aria-label="上へ"
                disabled={i === 0}
                onClick={() => void act(() => moveTrack(t.id, -1))}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="下へ"
                disabled={i === tracks.length - 1}
                onClick={() => void act(() => moveTrack(t.id, 1))}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="削除"
                onClick={() => void act(() => removeTrack(t.id))}
                className="p-1.5 rounded-md text-rose-300 hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ol>
      )}

      <p className="text-[11px] text-slate-500">
        リンクは Firestore に保存されるだけで、音声ファイルはこのアプリでは保存しません。曲の公開設定やリンク先が変わると再生できなくなります。再生を始めるには、メイン画面を一度タップするか、音楽ボタンを押してください。
      </p>
    </div>
  );
}
