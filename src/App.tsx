import React, { useState, useEffect } from 'react';
import { LandingPage } from './components/viralflow/LandingPage';
import { Sidebar, ViralFlowTab } from './components/viralflow/Sidebar';
import { TopHeader } from './components/viralflow/TopHeader';
import { AuthModal, AuthPage } from './components/viralflow/AuthModal';

// Views
import { DashboardView } from './components/viralflow/views/DashboardView';
import { ComposerView } from './components/viralflow/views/ComposerView';
import { VideoEditorLauncher } from './components/viralflow/views/VideoEditorLauncher';
import { AIStudioView } from './components/viralflow/views/AIStudioView';
import { SchedulerView } from './components/viralflow/views/SchedulerView';
import { AnalyticsView } from './components/viralflow/views/AnalyticsView';
import { MediaView } from './components/viralflow/views/MediaView';
import { SettingsView } from './components/viralflow/views/SettingsView';
import { getPendingPost } from './utils/composerStorage';
import { apiClient, AuthUser, ConnectedAccountData } from './utils/apiClient';
import {
  getSupabaseClient,
  mapSupabaseUser,
  parseOAuthUrlState,
  clearAuthParamsFromUrl,
} from './utils/supabaseClient';
import { AnalyzerPlatform } from './components/viralflow/SocialAccountAnalyzer';

export function App() {
  const [initialOAuth] = useState(() => parseOAuthUrlState());
  const [oauthCallbackError, setOauthCallbackError] = useState<string>(() => initialOAuth.errorMessage || '');
  const [isProcessingOAuth, setIsProcessingOAuth] = useState<boolean>(() => initialOAuth.hasAuthCallback);

  // View mode: 'landing' for Home Page, 'auth' for Sign Up / Log In page, 'app' for Studio & Dashboard
  const [viewMode, setViewMode] = useState<'landing' | 'auth' | 'app'>(() => {
    if (initialOAuth.hasError || initialOAuth.hasAuthCallback) {
      return 'auth';
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') || params.get('connected') || params.get('oauth_error') || window.location.hash === '#composer') {
        return 'app';
      }
    }
    return 'landing';
  });
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [activeTab, setActiveTab] = useState<ViralFlowTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['composer', 'video_editor', 'dashboard', 'ai_studio', 'scheduler', 'analytics', 'media', 'settings'].includes(tabParam)) {
        return tabParam as ViralFlowTab;
      }
      if (window.location.hash === '#composer') return 'composer';
    }
    return 'settings';
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccountData[]>([]);
  const [dashboardPlatform, setDashboardPlatform] = useState<AnalyzerPlatform>('instagram');
  const [creditsRemaining, setCreditsRemaining] = useState(245);

  useEffect(() => {
    let mounted = true;
    const sb = getSupabaseClient();

    const applyAuthenticatedUser = (user: AuthUser, accs: ConnectedAccountData[]) => {
      if (!mounted) return;
      setCurrentUser(user);
      setConnectedAccounts(accs);
      setIsProcessingOAuth(false);
      setOauthCallbackError('');
      setViewMode('app');
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const connectedParam = params.get('connected') as AnalyzerPlatform | null;
        if (connectedParam) {
          setDashboardPlatform(connectedParam);
          setActiveTab('dashboard');
        } else if (!params.get('tab')) {
          if (accs.length > 0) {
            setDashboardPlatform(accs[0].platform);
            setActiveTab('dashboard');
          } else {
            setActiveTab('settings');
          }
        }
      }
      clearAuthParamsFromUrl();
      apiClient.syncSupabaseSessionCookie().catch(() => {});
    };

    // 0. If returning from Meta/social HTTPS OAuth bridge back to local dev server, forward safely to loopback API callback
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const st = searchParams.get('state') || '';
      if (st.startsWith('hp_local|')) {
        const parts = st.split('|');
        const plat = parts[1] || '';
        const targetOrigin = decodeURIComponent(parts[2] || '');
        if (
          /^[a-z]+$/.test(plat) &&
          /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{2,5})?$/.test(targetOrigin) &&
          window.location.origin !== targetOrigin
        ) {
          window.location.replace(`${targetOrigin}/api/oauth/${plat}/callback${window.location.search}`);
          return () => {
            mounted = false;
          };
        }
      }
    }

    // 1. Register auth state listener FIRST (handles INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED)
    const sub = sb?.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (
        (event === 'INITIAL_SESSION' ||
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED') &&
        session?.user
      ) {
        const mapped = mapSupabaseUser(session.user);
        if (mapped) {
          apiClient
            .getMe()
            .then((me) => {
              if (!mounted) return;
              applyAuthenticatedUser(me.user || mapped, me.accounts || []);
            })
            .catch(() => {
              if (!mounted) return;
              const accs = Array.isArray(session.user.user_metadata?.connected_accounts)
                ? (session.user.user_metadata.connected_accounts as ConnectedAccountData[])
                : [];
              applyAuthenticatedUser(mapped, accs);
            });
        }
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setConnectedAccounts([]);
      }
    });

    // 2. Complete any OAuth callback or restore session on initial mount
    const bootstrapAuth = async () => {
      try {
        if (initialOAuth.hasError) {
          clearAuthParamsFromUrl();
          if (mounted) {
            setIsProcessingOAuth(false);
            setViewMode('auth');
          }
          return;
        }

        if (sb && initialOAuth.hasAuthCallback) {
          let { data } = await sb.auth.getSession();
          if (!data.session && initialOAuth.code) {
            const ex = await sb.auth.exchangeCodeForSession(initialOAuth.code);
            if (ex.error) throw ex.error;
            data = { session: ex.data.session };
          } else if (!data.session && initialOAuth.accessToken && initialOAuth.refreshToken) {
            const setRes = await sb.auth.setSession({
              access_token: initialOAuth.accessToken,
              refresh_token: initialOAuth.refreshToken,
            });
            if (setRes.error) throw setRes.error;
            data = { session: setRes.data.session };
          }

          if (data.session?.user) {
            const mapped = mapSupabaseUser(data.session.user);
            if (mapped) {
              const accs = Array.isArray(data.session.user.user_metadata?.connected_accounts)
                ? (data.session.user.user_metadata.connected_accounts as ConnectedAccountData[])
                : [];
              applyAuthenticatedUser(mapped, accs);
              return;
            }
          }
          if (mounted) {
            setIsProcessingOAuth(false);
            setOauthCallbackError('Could not complete Google Sign-In session. Please check Supabase Redirect URLs and try again.');
            setViewMode('auth');
            clearAuthParamsFromUrl();
          }
          return;
        }

        const res = await apiClient.getMe();
        if (!mounted) return;
        if (res.user) {
          applyAuthenticatedUser(res.user, res.accounts || []);
        } else {
          setIsProcessingOAuth(false);
        }
      } catch (err: unknown) {
        if (!mounted) return;
        setIsProcessingOAuth(false);
        if (initialOAuth.hasAuthCallback) {
          setOauthCallbackError(err instanceof Error ? err.message : 'Google Sign-In callback failed.');
          setViewMode('auth');
          clearAuthParamsFromUrl();
        }
      }
    };

    bootstrapAuth();

    return () => {
      mounted = false;
      sub?.data?.subscription?.unsubscribe();
    };
  }, [initialOAuth]);
  const [composerInitialCaption, setComposerInitialCaption] = useState<string | undefined>(undefined);
  const [composerInitialMedia, setComposerInitialMedia] = useState<{ url: string; type: 'video' | 'image'; name: string } | undefined>(undefined);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Tab Titles
  const getTabTitle = (tab: ViralFlowTab) => {
    switch (tab) {
      case 'dashboard': return 'Command Room';
      case 'composer': return 'Composer & Publisher';
      case 'video_editor': return 'Video & Reel Editor (Hiveposters Studio)';
      case 'ai_studio': return 'AI Content Studio';
      case 'scheduler': return 'Bento Scheduler';
      case 'analytics': return 'Telemetry & Receipts';
      case 'media': return 'Media Vault';
      case 'settings': return 'Platform Integrations';
      default: return 'Command Room';
    }
  };

  const handleSendToComposer = (caption: string) => {
    setComposerInitialCaption(caption);
    setActiveTab('composer');
  };

  const handleSendFromEditorToComposer = (data: { caption: string; videoUrl: string }) => {
    setComposerInitialCaption(data.caption);
    setComposerInitialMedia({
      url: data.videoUrl,
      type: 'video',
      name: 'opencut_export_1080p.mp4',
    });
    setActiveTab('composer');
  };

  const handleUseMediaInComposer = (asset: { url: string; type: 'video' | 'image'; title: string }) => {
    setComposerInitialMedia({
      url: asset.url,
      type: asset.type,
      name: asset.title,
    });
    setComposerInitialCaption((prev) => prev || 'New viral broadcast ready across 7 networks! 🔥');
    setActiveTab('composer');
  };

  // Cross-tab direct bridge: listen to exports from Hivepostly Studio (/editor.html)
  useEffect(() => {
    const handleStudioImport = (media: { url: string; type: 'video' | 'image'; name: string }, caption?: string) => {
      setComposerInitialMedia(media);
      if (caption) {
        setComposerInitialCaption(caption);
      }
      setActiveTab('composer');
    };

    // 1. window.opener.postMessage listener
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'HIVEPOSTLY_IMPORT_MEDIA' && event.data?.media?.url) {
        handleStudioImport(event.data.media, event.data.caption);
      }
    };
    window.addEventListener('message', handleMessage);

    // 2. BroadcastChannel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('hivepostly_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'HIVEPOSTLY_IMPORT_MEDIA' && event.data?.media?.url) {
          handleStudioImport(event.data.media, event.data.caption);
        }
      };
    } catch (e) {
      console.warn('BroadcastChannel not supported', e);
    }

    // 3. Storage event listener (across browser tabs)
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'hivepostly_pending_post' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data?.type === 'HIVEPOSTLY_IMPORT_MEDIA' && data?.media?.url) {
            handleStudioImport(data.media, data.caption);
            localStorage.removeItem('hivepostly_pending_post');
          }
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // 4. Tab focus & IndexedDB check
    const checkPending = async () => {
      try {
        const item = localStorage.getItem('hivepostly_pending_post');
        if (item) {
          const data = JSON.parse(item);
          if (data?.type === 'HIVEPOSTLY_IMPORT_MEDIA' && data?.media?.url) {
            handleStudioImport(data.media, data.caption);
            localStorage.removeItem('hivepostly_pending_post');
          }
        }
      } catch (err) {}

      // Check persistent IndexedDB for video blobs
      try {
        const post = await getPendingPost();
        if (post && post.mediaBlob) {
          const fileUrl = URL.createObjectURL(post.mediaBlob);
          handleStudioImport({
            url: fileUrl,
            type: post.mediaType || 'video',
            name: post.name || 'hivepostly_studio_edit.mp4'
          }, post.caption);
        }
      } catch (err) {}
    };
    window.addEventListener('focus', checkPending);
    checkPending();

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', checkPending);
      if (bc) bc.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFDF8] text-[#0A0A0A] font-body selection:bg-[#B8FF5C] selection:text-[#0A0A0A]">
      {/* 1. Public Landing Page View (Home Page First) */}
      {viewMode === 'landing' ? (
        <LandingPage
          isAuthenticated={Boolean(currentUser)}
          onEnterApp={() => setViewMode('app')}
          onOpenSignup={() => {
            setAuthMode('signup');
            setViewMode('auth');
          }}
          onOpenLogin={() => {
            setAuthMode('login');
            setViewMode('auth');
          }}
        />
      ) : viewMode === 'auth' ? (
        /* 2. Supabase Sign Up / Log In Page (Email & Google) */
        <AuthPage
          initialMode={authMode}
          initialError={oauthCallbackError}
          isProcessingOAuth={isProcessingOAuth}
          onBackHome={() => {
            setOauthCallbackError('');
            setViewMode('landing');
          }}
          onAuthSuccess={async (user) => {
            setCurrentUser(user);
            const me = await apiClient.getMe().catch(() => ({ user, accounts: [] as ConnectedAccountData[] }));
            const accs = me.accounts || [];
            setConnectedAccounts(accs);
            setViewMode('app');
            if (accs.length > 0) {
              setDashboardPlatform(accs[0].platform);
              setActiveTab('dashboard');
            } else {
              setActiveTab('settings');
            }
          }}
        />
      ) : (
        /* 3. In-App Command Room View */
        <div className="flex h-screen overflow-hidden">
          {/* Collapsible Left Sidebar */}
          <Sidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            userEmail={currentUser ? currentUser.email : 'Not signed in'}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={toggleSidebar}
            onLogout={async () => {
              await apiClient.logout().catch(() => {});
              setCurrentUser(null);
              setConnectedAccounts([]);
              setActiveTab('settings');
              setViewMode('landing');
            }}
            onViewLanding={() => setViewMode('landing')}
          />

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#FFFDF8]">
            {/* Top Header */}
            <TopHeader
              title={getTabTitle(activeTab)}
              onNewPost={() => {
                setComposerInitialCaption(undefined);
                setActiveTab('composer');
              }}
              onOpenAI={() => setActiveTab('ai_studio')}
              creditsRemaining={creditsRemaining}
            />

            {/* Inner Module View Container */}
            <main className={`flex-1 w-full ${activeTab === 'video_editor' ? 'p-3 sm:p-4 max-w-none' : 'p-6 sm:p-8 max-w-7xl mx-auto'}`}>
              {activeTab === 'dashboard' && (
                <DashboardView
                  onNavigate={setActiveTab}
                  onNewPost={() => setActiveTab('composer')}
                  connectedAccounts={connectedAccounts}
                  selectedPlatform={dashboardPlatform}
                  onSelectPlatform={setDashboardPlatform}
                  onAccountUpdated={(acc) => {
                    setConnectedAccounts((prev) => [acc, ...prev.filter((a) => a.platform !== acc.platform)]);
                  }}
                />
              )}

              {activeTab === 'composer' && (
                <ComposerView
                  initialCaption={composerInitialCaption}
                  initialMedia={composerInitialMedia}
                  onPostPublished={(post) => {
                    console.log('Post published:', post);
                  }}
                />
              )}

              {activeTab === 'video_editor' && (
                <VideoEditorLauncher
                  onOpenComposer={() => setActiveTab('composer')}
                  recentMedia={composerInitialMedia}
                />
              )}

              {activeTab === 'ai_studio' && (
                <AIStudioView
                  onSendToComposer={handleSendToComposer}
                  onSendToEditor={(_scriptText) => {
                    setActiveTab('video_editor');
                  }}
                  onUseCredit={() => setCreditsRemaining((prev) => Math.max(0, prev - 1))}
                  creditsRemaining={creditsRemaining}
                />
              )}

              {activeTab === 'scheduler' && (
                <SchedulerView onNewPost={() => setActiveTab('composer')} />
              )}

              {activeTab === 'analytics' && <AnalyticsView />}

              {activeTab === 'media' && (
                <MediaView 
                  onUseMediaInComposer={handleUseMediaInComposer}
                  onOpenInEditor={(videoUrl) => {
                    setActiveTab('video_editor');
                  }}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  currentUser={currentUser}
                  connectedAccounts={connectedAccounts}
                  onAuthChange={(user, accs) => {
                    setCurrentUser(user);
                    setConnectedAccounts(accs);
                  }}
                  onAccountConnectedAndAnalyze={(platform) => {
                    setDashboardPlatform(platform as AnalyzerPlatform);
                    setActiveTab('dashboard');
                  }}
                  onGoToDashboard={() => setActiveTab('dashboard')}
                  onOpenAuth={(mode) => {
                    setAuthMode(mode);
                    setIsAuthModalOpen(true);
                  }}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Auth Modal for quick Sign in / Sign up inside App */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authMode}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={async (user) => {
          setCurrentUser(user);
          const me = await apiClient.getMe().catch(() => ({ user, accounts: [] as ConnectedAccountData[] }));
          const accs = me.accounts || [];
          setConnectedAccounts(accs);
          setViewMode('app');
          setActiveTab('settings');
        }}
      />
    </div>
  );
}

export default App;
