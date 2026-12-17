import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Music, Trash2, Upload } from 'lucide-react';
import {
  addTracks,
  listTracks,
  moveTrack,
  onMusicChanged,
  removeTrack,
  type StoredTrack,
} from '../lib/musicLibrary';

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function MusicLibraryPanel() {
  const [tracks, setTracks] = useState<StoredTrack[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => setTracks(await listTracks()), []);

  useEffect(() => {
    void refresh();
    return onMusicChanged(() => void refresh());
  }, [refresh]);

  const onFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const { added, skipped } = await addTracks(Array.from(list));
      setNotice(
        skipped.length > 0
          ? `${added}曲を追加しました。読み込めなかったファイル: ${skipped.join('、')}(音声ファイルで60MB以下のみ対応)`
          : `${added}曲を追加しました。`,
      );
    } catch {
      setNotice('保存できませんでした。ブラウザの保存容量をご確認ください。');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="pt-2 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-slate-100 flex items-center gap-2">
            <Music className="w-4 h-4 text-amber-300" />
            音楽ファイルをインポート
          </div>
          <div className="text-xs text-slate-400 mt-0.5">
            追加した曲はメイン画面で上から順に自動再生され、最後まで流れたら最初に戻ってずっと繰り返します。曲がない場合は内蔵BGMを使います。
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-300 text-slate-950 text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          {busy ? '追加中…' : '曲を追加'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>

      {notice && <p className="text-xs text-amber-200">{notice}</p>}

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
              <span className="flex-1 min-w-0 text-sm text-slate-100 truncate">{t.name}</span>
              <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{formatSize(t.size)}</span>
              <button
                type="button"
                aria-label="上へ"
                disabled={i === 0}
                onClick={() => void moveTrack(t.id, -1)}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="下へ"
                disabled={i === tracks.length - 1}
                onClick={() => void moveTrack(t.id, 1)}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="削除"
                onClick={() => void removeTrack(t.id)}
                className="p-1.5 rounded-md text-rose-300 hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ol>
      )}

      <p className="text-[11px] text-slate-500">
        曲はこのブラウザ内に保存されます。メイン画面を表示するブラウザで追加してください(別の端末には共有されません)。
      </p>
    </div>
  );
}
