import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { switchDb } from './shellFirebase';
import { EVENTS, cacheEvent, isEventId, readCachedEvent, readEventOverride, type EventId } from './events';

const EventSwitchPage = lazy(() => import('./EventSwitchPage'));
const ChristmasApp = lazy(() => import('../apps/christmas/entry'));
const NewYearApp = lazy(() => import('../apps/newyear/entry'));

const FADE_FLAG = 'app-event-switched';

function useIsSwitchPage() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'event';
}

function applyHead(id: EventId) {
  const e = EVENTS[id];
  document.title = e.title;
  const set = (sel: string, attr: string, val: string) => document.querySelector(sel)?.setAttribute(attr, val);
  set('meta[name="description"]', 'content', e.description);
  set('meta[property="og:title"]', 'content', e.title);
  set('meta[property="og:description"]', 'content', e.description);
  const icon = id === 'newyear' ? '/favicon.svg' : 'data:,';
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = icon;
}

/**
 * Picks which event app to show. The choice lives in Firestore (`meta/event` of the Christmas project) and is
 * watched in real time: when an admin changes it, every open screen fades out and reloads into the other event.
 * The last known choice is cached so a reload never flashes the wrong event.
 */
export function EventShell() {
  const override = useMemo(readEventOverride, []);
  const isSwitchPage = useIsSwitchPage();
  const [active, setActive] = useState<EventId | null>(() => override ?? readCachedEvent());
  const [leaving, setLeaving] = useState(false);
  const shown = useRef<EventId | null>(active);
  const [arrived, setArrived] = useState(() => {
    try {
      return window.sessionStorage.getItem(FADE_FLAG) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!arrived) return;
    try {
      window.sessionStorage.removeItem(FADE_FLAG);
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => setArrived(false), 120);
    return () => window.clearTimeout(t);
  }, [arrived]);

  useEffect(() => {
    if (override || isSwitchPage) return; // preview tab / switch page: not driven by the live choice
    // never leave a first-time visitor on a blank screen if the switch cannot be read
    const fallback = window.setTimeout(() => {
      if (!shown.current) {
        shown.current = 'christmas';
        setActive('christmas');
      }
    }, 3500);
    const unsub = onSnapshot(
      doc(switchDb, 'meta', 'event'),
      (snap) => {
        const v = snap.exists() ? snap.data()?.active : 'christmas';
        const next: EventId = isEventId(v) ? v : 'christmas';
        cacheEvent(next);
        if (!shown.current) {
          shown.current = next;
          setActive(next);
        } else if (shown.current !== next) {
          // fade out, then reload straight into the other event (clean audio, timers, listeners and styles)
          setLeaving(true);
          try {
            window.sessionStorage.setItem(FADE_FLAG, '1');
          } catch {
            /* ignore */
          }
          window.setTimeout(() => window.location.reload(), 900);
        }
      },
      () => {
        // unreadable (rules not published yet / offline): keep what is shown, or fall back to Christmas
        if (!shown.current) {
          shown.current = readCachedEvent() ?? 'christmas';
          setActive(shown.current);
        }
      },
    );
    return () => {
      window.clearTimeout(fallback);
      unsub();
    };
  }, [override, isSwitchPage]);

  useEffect(() => {
    if (active) applyHead(active);
  }, [active]);

  if (isSwitchPage) {
    return (
      <Suspense fallback={null}>
        <EventSwitchPage />
      </Suspense>
    );
  }

  const next = active;
  const splash = (
    <div style={{ position: 'fixed', inset: 0, background: '#14110f' }} aria-hidden="true" />
  );

  return (
    <>
      {next ? (
        <Suspense fallback={splash}>{next === 'newyear' ? <NewYearApp /> : <ChristmasApp />}</Suspense>
      ) : (
        splash
      )}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2000,
          pointerEvents: 'none',
          background: 'radial-gradient(circle at 50% 40%, #fff6dc 0%, #ffe3a3 40%, #f7b955 100%)',
          opacity: leaving || arrived ? 1 : 0,
          transition: 'opacity 800ms ease',
        }}
        aria-hidden="true"
      />
    </>
  );
}
