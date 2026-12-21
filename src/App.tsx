import React, { useCallback, useEffect, useState } from 'react';
import { StageThemeProvider } from './lib/stageTheme';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileSubmitView } from './components/MobileSubmitView';
import { PublicStage } from './components/PublicStage';
import { VoteView } from './components/VoteView';
import {
  useApprovedWishes,
  useCustomIcons,
  useStageSettings,
} from './hooks/useEventData';

type AppMode = 'display' | 'submit' | 'admin' | 'vote';

function readModeFromUrl(): AppMode {
  if (typeof window === 'undefined') return 'display';
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  if (mode === 'submit' || mode === 'admin' || mode === 'display' || mode === 'vote') {
    return mode;
  }
  return 'display';
}

function EventWorkspace() {
  const [mode, setMode] = useState<AppMode>(readModeFromUrl);

  const { settings } = useStageSettings();
  const { icons: customIcons } = useCustomIcons(mode === 'admin');
  // Guests who scanned a QR code only get the submit / vote page: they never load the wall (no realtime listener).
  const { wishes: approvedWishes, loading: approvedLoading } = useApprovedWishes(mode !== 'submit' && mode !== 'vote');

  useEffect(() => {
    const onPopState = () => setMode(readModeFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigateMode = useCallback((nextMode: AppMode) => {
    setMode(nextMode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextMode === 'display') {
        url.searchParams.delete('mode');
      } else {
        url.searchParams.set('mode', nextMode);
      }
      window.history.pushState({}, '', url.toString());
    }
  }, []);

  const view = (): React.ReactNode => {
    if (mode === 'submit') {
      return (
        <MobileSubmitView settings={settings} customIcons={customIcons} />
      );
    }

    if (mode === 'vote') {
      return (
        <VoteView settings={settings} customIcons={customIcons} />
      );
    }

    if (mode === 'admin') {
      return (
        <AdminDashboard
          settings={settings}
          customIcons={customIcons}
          onNavigateMode={handleNavigateMode}
        />
      );
    }

    return (
      <PublicStage
        settings={settings}
        wishes={approvedWishes}
        wishesLoading={approvedLoading}
        customIcons={customIcons}
        onNavigateMode={handleNavigateMode}
      />
    );
  };

  // The admin keeps its own dark look; every guest-facing page follows the chosen colour theme / card style.
  if (mode === 'admin') return view();
  return (
    <StageThemeProvider theme={settings.theme} cardStyle={settings.cardStyle}>
      {view()}
    </StageThemeProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EventWorkspace />
    </ErrorBoundary>
  );
}
