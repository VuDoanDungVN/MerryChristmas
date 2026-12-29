import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { castVote, useVotes } from '../lib/votes';
import { useWishPages, WISH_PAGE_SIZE } from '../hooks/useWishPages';
import { WishGraphic } from './PublicStage';
import { FORTUNES, MESSAGE_WHITESPACE, WISH_KINDS } from '../lib/wishStyle';
import { bgGradient, useStageTheme } from '../lib/stageTheme';
import { WashiBackdrop } from './WashiBackdrop';
import type { CustomIcon, StageSettings, Wish } from '../types/christmas';

const SEARCH_DEBOUNCE_MS = 600;

/**
 * Page opened from the ranking QR code / after sending a wish: every wish that was sent (20 per page,
 * searchable by sender name), with a ❤ vote button (one vote per wish per device, no limit on how many wishes).
 */
export function VoteView({
  settings,
  customIcons,
  isIconHidden,
  iconRulesLoading,
}: {
  settings: StageSettings;
  customIcons: CustomIcon[];
  isIconHidden: (shapeId: string) => boolean;
  iconRulesLoading: boolean;
}) {
  const { palette } = useStageTheme();
  const { votedIds, count } = useVotes();
  const { wishes: pageWishes, loading: pageLoading, error, page, term, hasPrev, hasNext, next, prev, search, refresh, bumpHeart } = useWishPages();
  const loading = pageLoading || iconRulesLoading;
  const wishes = iconRulesLoading ? [] : pageWishes.filter((w) => !isIconHidden(w.shapeId));
  const [text, setText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  // A wish is opened (its full text shown) before it can be voted for; the list itself has no vote button.
  const [openId, setOpenId] = useState<string | null>(null);
  const openWish = openId ? wishes.find((w) => w.id === openId) ?? null : null;
  const topRef = useRef<HTMLDivElement | null>(null);

  // Search only after the user stops typing (and never for an unchanged term), so typing does not spam the API.
  useEffect(() => {
    const t = window.setTimeout(() => search(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [text, search]);

  const go = (fn: () => void) => {
    setOpenId(null);
    fn();
    topRef.current?.scrollIntoView({ block: 'start' });
  };

  const vote = (w: Wish) => {
    const ok = castVote(w.id);
    if (ok) bumpHeart(w.id);
    setToast(ok ? `❤ 「${w.authorName}」さんに投票しました!` : '投票できませんでした');
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div
      className="min-h-screen relative isolate"
      style={{ background: bgGradient(palette, '50% 20%'), color: palette.onBg, fontFamily: 'inherit' }}
    >
      <WashiBackdrop fixed />
      <div ref={topRef} />
      <header
        className="sticky top-0 z-10 px-4 pt-4 pb-3 backdrop-blur"
        style={{ background: `color-mix(in srgb, ${palette.bg[2]} 92%, transparent)`, borderBottom: `1px solid ${palette.panelBorder}` }}
      >
        <h1 className="text-center text-lg font-bold">🎍 {settings.eventTitle}</h1>
        <p className="text-center text-xs text-white/80 mt-0.5">メッセージをタップして内容を読んでから ❤ で投票しよう</p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div
            className="px-3 py-1.5 rounded-full text-sm font-bold"
            style={{ background: palette.accent, color: palette.accentText }}
          >
            ❤ 投票済み {count} 件
          </div>
          <button
            type="button"
            onClick={refresh}
            aria-label="更新"
            className="min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: 'rgba(128,128,128,0.22)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            更新
          </button>
        </div>

        <div className="mt-2.5 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(text.trim());
            }}
            placeholder="名前で検索 (先頭一致)"
            maxLength={40}
            className="w-full min-h-[44px] rounded-full pl-9 pr-9 text-sm text-white placeholder:text-white/50 outline-none"
            style={{ background: palette.isLight ? 'rgba(26,38,31,0.06)' : 'rgba(0,0,0,0.32)', border: `1px solid ${palette.isLight ? 'rgba(26,38,31,0.35)' : 'rgba(255,255,255,0.25)'}`, color: palette.onBg }}
          />
          {text && (
            <button
              type="button"
              onClick={() => setText('')}
              aria-label="検索をクリア"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11px] text-white/70">何件でも投票できます・同じメッセージには1票だけ(取り消し不可)・検索は大文字小文字を区別します</p>
      </header>

      <main className="relative z-[1] px-3 py-3 flex flex-col gap-3 max-w-xl mx-auto">
        {term && (
          <p className="text-xs text-white/80">
            「{term}」で始まる名前の検索結果 ・ {page + 1} ページ目
          </p>
        )}
        {loading && <p className="text-center text-sm text-white/80 py-10">読み込み中...</p>}
        {error && <p className="text-center text-sm text-red-300 py-6">{error}</p>}
        {!loading && !error && wishes.length === 0 && (
          <p className="text-center text-sm text-white/80 py-10">
            {term ? '該当するメッセージはありません。' : 'まだメッセージがありません。'}
          </p>
        )}
        {wishes.map((w, i) => {
          const voted = votedIds.includes(w.id);
          return (
            <motion.button
              key={w.id}
              type="button"
              onClick={() => setOpenId(w.id)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.04 }}
              className="flex items-center gap-3 rounded-2xl p-3 text-left w-full cursor-pointer active:scale-[0.99] transition-transform"
              style={{ background: palette.card, color: palette.cardText, border: `1px solid ${palette.panelBorder}` }}
              aria-label={`${w.authorName}さんのメッセージを開く`}
            >
              <div className="shrink-0 relative" style={{ width: 64, height: 64 }}>
                <WishGraphic wish={w} shapeId={w.shapeId} customIcons={customIcons} className="w-full h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm truncate">
                  {w.kind && w.kind !== 'wish' && <span className="mr-1.5">{WISH_KINDS.find((k) => k.id === w.kind)?.emoji}{w.toName ? ` ${w.toName}さんへ` : ''} </span>}
                  {w.kanji && <span className="ny-brush mr-1.5 px-1.5 rounded" style={{ background: '#fff6e0', color: '#2a1008' }}>{w.kanji}</span>}
                  {w.authorName}
                  {w.fortune && <span className="ml-1.5 text-[11px] font-bold px-1.5 rounded" style={{ background: '#d7263d', color: '#fff6e0' }}>{FORTUNES[w.fortune].label}</span>}
                </div>
                <p className="text-sm text-white/90 leading-snug line-clamp-2 break-words" style={MESSAGE_WHITESPACE}>{w.message}</p>
                <div className="text-[11px] text-white/60 mt-0.5">タップして開く</div>
              </div>
              <div className="shrink-0 min-w-[48px] flex flex-col items-center justify-center">
                <span className="text-xl leading-none">{voted ? '❤️' : '🤍'}</span>
                <span className="text-xs font-bold tabular-nums mt-0.5">{w.hearts ?? 0}</span>
              </div>
            </motion.button>
          );
        })}

        {(hasPrev || hasNext) && (
          <nav className="flex items-center justify-between gap-2 pt-1" aria-label="ページ送り">
            <button
              type="button"
              onClick={() => go(prev)}
              disabled={!hasPrev || loading}
              className="min-h-[44px] px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-default"
              style={{ background: 'rgba(128,128,128,0.22)' }}
            >
              <ChevronLeft className="w-4 h-4" />
              前へ
            </button>
            <span className="text-sm font-semibold tabular-nums text-white/90">
              {page + 1} ページ
              <span className="text-xs text-white/60"> ({WISH_PAGE_SIZE}件ずつ)</span>
            </span>
            <button
              type="button"
              onClick={() => go(next)}
              disabled={!hasNext || loading}
              className="min-h-[44px] px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-default"
              style={{ background: 'rgba(128,128,128,0.22)' }}
            >
              次へ
              <ChevronRight className="w-4 h-4" />
            </button>
          </nav>
        )}
        <div className="h-16" />
      </main>

      {openWish && (
        <div
          className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-3"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setOpenId(null)}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="relative w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl p-5 flex flex-col items-center text-center"
            style={{ background: palette.card, color: palette.cardText, border: `1px solid ${palette.panelBorder}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpenId(null)}
              aria-label="閉じる"
              className="absolute right-3 top-3 w-9 h-9 flex items-center justify-center rounded-full cursor-pointer"
              style={{ background: 'rgba(128,128,128,0.22)' }}
            >
              <X className="w-4 h-4" />
            </button>
            <div style={{ width: 120, height: 120 }}>
              <WishGraphic wish={openWish} shapeId={openWish.shapeId} customIcons={customIcons} className="w-full h-full" />
            </div>
            {(openWish.kanji || openWish.fortune) && (
              <div className="mt-2 flex items-center justify-center gap-3">
                {openWish.kanji && (
                  <div className="ny-seal" style={{ width: 64, height: 64 }}>
                    <span className="ny-brush" style={{ fontSize: 38, lineHeight: 1 }}>{openWish.kanji}</span>
                    <span style={{ fontSize: 8, color: '#d7263d', fontWeight: 700 }}>今年の一字</span>
                  </div>
                )}
                {openWish.fortune && (
                  <div className="ny-stamp ny-brush" style={{ fontSize: 26, padding: '2px 12px' }}>{FORTUNES[openWish.fortune].label}</div>
                )}
              </div>
            )}
            {openWish.kind && openWish.kind !== 'wish' && (
              <div className="mt-2 text-sm font-semibold" style={{ color: palette.highlight }}>
                {WISH_KINDS.find((k) => k.id === openWish.kind)?.emoji} {openWish.toName ? `${openWish.toName} さんへ` : ''}
              </div>
            )}
            <div className="mt-2 font-bold text-base break-words max-w-full">{openWish.authorName}</div>
            <p className="mt-2 text-base leading-relaxed break-words text-white/95" style={MESSAGE_WHITESPACE}>
              {openWish.message}
            </p>
            {(() => {
              const voted = votedIds.includes(openWish.id);
              return (
                <button
                  type="button"
                  onClick={() => vote(openWish)}
                  disabled={voted}
                  className="mt-5 min-h-[52px] px-6 rounded-full inline-flex items-center gap-2 text-base font-bold cursor-pointer disabled:cursor-default active:scale-95 transition-transform"
                  style={
                    voted
                      ? { background: 'rgba(255,77,109,0.25)', border: '1px solid #ff4d6d', color: palette.cardText }
                      : { background: palette.accent, color: palette.accentText }
                  }
                >
                  <span className="text-xl leading-none">{voted ? '❤️' : '🤍'}</span>
                  <span>{voted ? '投票済み' : '投票する'}</span>
                  <span className="tabular-nums">{openWish.hearts ?? 0}</span>
                </button>
              );
            })()}
            <p className="mt-2 text-[11px] text-white/60">同じメッセージには1票だけ・取り消しはできません</p>
          </motion.div>
        </div>
      )}

      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 bottom-6 z-40 px-4 py-2 rounded-full text-sm font-semibold shadow-lg"
          style={{ background: palette.accent, color: palette.accentText }}
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
