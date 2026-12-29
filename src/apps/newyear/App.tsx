import React, { useCallback, useEffect, useState } from 'react';
import { StageThemeProvider } from './lib/stageTheme';
import { AdminDashboard } from './components/AdminDashboard';
import { LoginView } from './components/LoginView';
import { useAuth } from './lib/auth';
import { useIsIconHidden } from './lib/iconVisibility';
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

  const { settings, loading: settingsLoading } = useStageSettings();
  const auth = useAuth();
  const { icons: customIcons, loading: iconsLoading } = useCustomIcons(mode === 'admin');
  const isIconHidden = useIsIconHidden(settings.disabledBuiltInIds, customIcons);
  // Until both are known we cannot tell which icons are switched off, so no wish is shown yet.
  const iconRulesLoading = settingsLoading || iconsLoading;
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
        <VoteView
          settings={settings}
          customIcons={customIcons}
          isIconHidden={isIconHidden}
          iconRulesLoading={iconRulesLoading}
        />
      );
    }

    if (mode === 'admin') {
      if (!auth.ready) {
        return <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">読み込み中…</div>;
      }
      // Nobody gets past this without a signed-in account that has a role (admin / manager).
      if (!auth.user || !auth.role) {
        return (
          <LoginView
            noPermissionEmail={auth.user ? auth.user.email ?? auth.user.uid : null}
            onSignIn={auth.signIn}
            onSignOut={auth.signOut}
            onBack={() => handleNavigateMode('display')}
          />
        );
      }
      return (
        <AdminDashboard
          settings={settings}
          customIcons={customIcons}
          role={auth.role}
          email={auth.user.email}
          onSignOut={async () => {
            await auth.signOut();
            handleNavigateMode('display');
          }}
          onNavigateMode={handleNavigateMode}
        />
      );
    }

    return (
      <PublicStage
        settings={settings}
        wishes={approvedWishes}
        wishesLoading={approvedLoading || iconRulesLoading}
        isIconHidden={isIconHidden}
        customIcons={customIcons}
        canManage={auth.role !== null}
        showLogin={auth.ready && auth.role === null}
        account={auth.user ? { name: auth.name ?? auth.user.email ?? '', email: auth.user.email, role: auth.role } : null}
        onSignOut={auth.signOut}
        onNavigateMode={handleNavigateMode}
      />
    );
  };

  // The admin keeps its own dark look; every guest-facing page follows the chosen colour theme / card style.
  if (mode === 'admin') return view();
  return (
    <StageThemeProvider theme={settings.theme} cardStyle={settings.cardStyle} auto={settings.themeAuto !== false}>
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
