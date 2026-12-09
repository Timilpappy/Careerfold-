import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  Compass,
  FileText,
  Flame,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import { apiFetch } from './lib/api';
import {
  AppView,
  BootstrapPayload,
  COMMUNITY_CATEGORIES,
  CommunityItem,
  PostItem,
} from './types';
import { Avatar, CoverImage } from './components/Avatar';
import { EmptyStateIllustration } from './components/EmptyStateIllustration';
import { QuickPollWidget } from './components/QuickPollWidget';
import { LandingView } from './components/LandingView';
import { OnboardingModal } from './components/OnboardingModal';
import { PostCard } from './components/PostCard';
import { CommunityDetailView } from './components/CommunityDetailView';
import { MessagesView } from './components/MessagesView';
import { EventsView } from './components/EventsView';
import { CircleConnectView, OpportunitiesView } from './components/OpportunitiesAndConnectView';
import { CvStudioView } from './components/CvStudioView';
import {
  AdminDashboardView,
  NotificationsView,
  ProfileView,
  SettingsView,
} from './components/ProfileAndSettingsView';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [inAppPreview, setInAppPreview] = useState(false);
  const [view, setView] = useState<AppView>('home');
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [cvOpportunityId, setCvOpportunityId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Feed & Explore filters
  const [feedFilter, setFeedFilter] = useState<'all' | 'my-circles' | 'following' | 'poll' | 'question'>('all');
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreCategory, setExploreCategory] = useState<string>('All');

  // Modals & Inline Widgets
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [composeCommunityId, setComposeCommunityId] = useState<number | null>(null);
  const [showCreateCommunity, setShowCreateCommunity] = useState(false);
  const [showQuickPoll, setShowQuickPoll] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const payload = await apiFetch<BootstrapPayload>('/api/bootstrap');
      setData(payload);
    } catch (err) {
      console.error('Failed to load Careerfold data:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async () => {
      setAuthReady(true);
      await loadBootstrap();
    });
    return () => unsub();
  }, [loadBootstrap]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      await loadBootstrap();
    } catch (err: any) {
      setAuthError(err.message || 'Sign-in popup was closed or blocked.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setInAppPreview(false);
    setView('home');
    await loadBootstrap();
  };

  const handleJoinCommunity = async (communityId: number) => {
    if (!data?.currentUser) return handleSignIn();
    await apiFetch(`/api/communities/${communityId}/join`, { method: 'POST' });
    await loadBootstrap();
  };

  const handleOpenCommunity = (communityId: number) => {
    setSelectedCommunityId(communityId);
    setView('community');
    setMobileMenuOpen(false);
  };

  const handleOpenMember = (memberId: number) => {
    setSelectedMemberId(memberId);
    setView('profile');
    setMobileMenuOpen(false);
  };

  const handleStartMessage = async (targetUserId: number) => {
    if (!data?.currentUser) return handleSignIn();
    const res = await apiFetch<{ conversationId: number }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ participantIds: [targetUserId], type: 'direct' }),
    });
    setActiveConversationId(res.conversationId);
    setView('messages');
    setMobileMenuOpen(false);
  };

  const handleFollowMember = async (memberId: number) => {
    if (!data?.currentUser) return handleSignIn();
    await apiFetch(`/api/members/${memberId}/follow`, { method: 'POST' });
    await loadBootstrap();
  };

  if (!authReady || (loadingData && !data)) {
    return (
      <div className="min-h-screen bg-[#F3F6FB] dark:bg-[#090E1A]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex gap-8 py-6 animate-pulse">
          <aside className="hidden lg:block w-60 shrink-0 space-y-5">
            <div className="h-7 w-28 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-9 w-full rounded-lg bg-slate-200/75 dark:bg-slate-800/70" />
              ))}
            </div>
            <div className="h-10 w-full rounded-lg bg-[#1D4ED8]/25" />
          </aside>

          <main className="flex-1 min-w-0 space-y-6">
            <div className="h-24 w-full rounded-xl bg-[#0B1324]/85 dark:bg-slate-900" />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="h-28 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800" />
              <div className="h-28 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800" />
            </div>
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-3.5 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              </div>
            ))}
          </main>

          <aside className="hidden xl:block w-80 shrink-0 space-y-5">
            <div className="h-52 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800" />
            <div className="h-44 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800" />
          </aside>
        </div>
      </div>
    );
  }

  const currentUser = data?.currentUser || null;
  const communities = data?.communities || [];
  const posts = data?.posts || [];
  const events = data?.events || [];
  const opportunities = data?.opportunities || [];
  const resources = data?.resources || [];
  const members = data?.members || [];

  // Show Landing Page when not signed in and user hasn't clicked "Preview Communities"
  if (!currentUser && !inAppPreview) {
    return (
      <LandingView
        communities={communities}
        events={events}
        opportunities={opportunities}
        memberCount={members.length}
        postCount={posts.length}
        onSignIn={handleSignIn}
        onBrowsePublic={() => {
          setInAppPreview(true);
          setView('explore');
        }}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  const myCommunityIds = communities
    .filter((c) => c.membership?.status === 'approved')
    .map((c) => c.id);

  const followingIds = members.filter((m) => m.isFollowing).map((m) => m.id);

  const filteredFeedPosts = posts.filter((p) => {
    if (feedFilter === 'my-circles') return myCommunityIds.includes(p.communityId);
    if (feedFilter === 'following') return followingIds.includes(p.authorId);
    if (feedFilter === 'poll') return p.postType === 'poll';
    if (feedFilter === 'question') return p.postType === 'question';
    return true;
  });

  const filteredCommunities = communities.filter((c) => {
    const matchesCat = exploreCategory === 'All' || c.category === exploreCategory;
    const q = exploreQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const selectedCommunity = communities.find((c) => c.id === selectedCommunityId) || null;
  const viewedMember =
    selectedMemberId && selectedMemberId !== currentUser?.id
      ? members.find((m) => m.id === selectedMemberId) || null
      : null;

  const leaderboard = [...members].sort((a, b) => b.points - a.points).slice(0, 5);
  const suggestedCommunities = communities
    .filter((c) => !c.membership && c.privacy === 'public')
    .slice(0, 3);

  const nextSpotlightEvent =
    events.find((ev) => new Date(ev.eventDate).getTime() >= Date.now()) || events[0] || null;
  const trendingSpotlightPost =
    [...posts].sort(
      (a, b) => b.likeCount + b.commentCount * 2 - (a.likeCount + a.commentCount * 2)
    )[0] || null;

  const navItems: { id: AppView; label: string; icon: any; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'my-circles', label: 'My Circles', icon: Layers },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
    { id: 'cv-studio', label: 'CV Studio', icon: FileText },
    { id: 'connect', label: 'Peer Connect', icon: Users },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: data?.unreadNotifications || 0,
    },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(currentUser?.role === 'admin'
      ? [{ id: 'admin' as AppView, label: 'Admin Console', icon: ShieldAlert }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F3F6FB] dark:bg-[#090E1A] text-[#0B1324] dark:text-slate-100">
      {/* First-time Onboarding Modal */}
      {currentUser && !currentUser.onboarded && (
        <OnboardingModal
          user={currentUser}
          communities={communities}
          onComplete={loadBootstrap}
        />
      )}

      {/* Mobile Header (<lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setView('home')}
          className="font-display font-bold text-lg text-[#0B1324] dark:text-white cursor-pointer"
        >
          Careerfold
        </button>
        <div className="flex items-center gap-2">
          {!currentUser ? (
            <button
              type="button"
              onClick={handleSignIn}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Sign in
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCreatePost(true)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              New Post
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-72 h-full bg-white dark:bg-[#111827] p-5 space-y-2 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-display font-bold text-xl pb-3 border-b border-slate-100 dark:border-slate-800">
              Careerfold
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'profile') setSelectedMemberId(null);
                    setView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="font-mono text-xs text-[#1D4ED8] tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
            {currentUser && (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-600 mt-4 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Desktop Shell */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex gap-8 pb-20 lg:pb-10">
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:flex flex-col justify-between w-60 shrink-0 sticky top-0 h-screen py-6">
          <div className="space-y-6 overflow-y-auto pr-1">
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => setView('home')}
                className="font-display text-xl font-bold tracking-tight text-[#0B1324] dark:text-white cursor-pointer"
              >
                Careerfold
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-lg text-slate-500 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  view === item.id || (view === 'community' && item.id === 'my-circles');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'profile') setSelectedMemberId(null);
                      setView(item.id);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] border border-slate-200/80 dark:border-slate-800 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#0B1324] dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-900/50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => (currentUser ? setShowCreatePost(true) : handleSignIn())}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Post
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800">
            {currentUser ? (
              <div className="flex items-center justify-between gap-2 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMemberId(null);
                    setView('profile');
                  }}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate text-[#0B1324] dark:text-white">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      @{currentUser.username}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0B1324] dark:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </aside>

        {/* Center Main Column */}
        <main className="flex-1 min-w-0 py-6">
          {/* Guest preview banner */}
          {!currentUser && (
            <div className="mb-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-slate-600 dark:text-slate-300">
                You are previewing public communities on Careerfold. Sign in to join circles, post,
                vote, and message members.
              </div>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          )}

          {view === 'home' && (
            <div className="space-y-6">
              <div className="bg-[#0B1324] text-white border border-slate-800 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-xl font-bold text-white">
                      {currentUser ? `Welcome back, ${currentUser.name.split(' ')[0]}` : 'Community Feed'}
                    </h1>
                    <p className="text-sm text-slate-300 mt-1">
                      Discussions, questions, and polls from circles across Careerfold.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        currentUser ? setShowQuickPoll((prev) => !prev) : handleSignIn()
                      }
                      aria-expanded={showQuickPoll}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        showQuickPoll
                          ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <BarChart3 className="w-4 h-4 text-[#10B981]" />
                      <span>Quick Poll</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (currentUser ? setShowCreatePost(true) : handleSignIn())}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Share with Circle
                    </button>
                  </div>
                </div>

                {currentUser && showQuickPoll && (
                  <QuickPollWidget
                    communities={communities}
                    onClose={() => setShowQuickPoll(false)}
                    onPublished={loadBootstrap}
                  />
                )}
              </div>

              {/* Happening This Week Spotlight Strip */}
              {(nextSpotlightEvent || trendingSpotlightPost) && (
                <section aria-label="Happening This Week" className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Happening This Week
                    </h2>
                    <button
                      type="button"
                      onClick={() => setView('events')}
                      className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      All events →
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {nextSpotlightEvent && (
                      <div
                        onClick={() => setView('events')}
                        className="group bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 hover:border-[#1D4ED8]/50 rounded-xl overflow-hidden flex items-stretch transition-colors cursor-pointer"
                      >
                        <CoverImage
                          src={nextSpotlightEvent.bannerUrl}
                          alt={nextSpotlightEvent.title}
                          className="w-24 sm:w-28 shrink-0"
                        />
                        <div className="p-3.5 min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8]">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {new Date(nextSpotlightEvent.eventDate).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                                ·
                              </span>
                              <span className="capitalize text-[#059669]">
                                {nextSpotlightEvent.attendanceMode}
                              </span>
                            </div>
                            <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white line-clamp-2 mt-1 leading-snug">
                              {nextSpotlightEvent.title}
                            </h3>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">{nextSpotlightEvent.community.name}</span>
                            <span className="font-mono tabular-nums text-[#0B1324] dark:text-slate-200 font-semibold shrink-0 ml-2">
                              {nextSpotlightEvent.goingCount} going
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {trendingSpotlightPost && (
                      <div
                        onClick={() => handleOpenCommunity(trendingSpotlightPost.community.id)}
                        className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 hover:border-[#059669]/50 rounded-xl p-4 flex flex-col justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                              <Flame className="w-3 h-3" /> Trending Discussion
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </div>
                          <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white line-clamp-2 mt-1 leading-snug">
                            {trendingSpotlightPost.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Avatar
                              name={trendingSpotlightPost.author.name}
                              src={trendingSpotlightPost.author.avatarUrl}
                              size="xs"
                            />
                            <span className="truncate">
                              {trendingSpotlightPost.community.name}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums shrink-0">
                            {trendingSpotlightPost.likeCount} likes · {trendingSpotlightPost.commentCount} replies
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Feed Filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'all', label: 'All Feed' },
                    { id: 'my-circles', label: 'My Circles' },
                    { id: 'following', label: 'Following' },
                    { id: 'question', label: 'Questions' },
                    { id: 'poll', label: 'Polls' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFeedFilter(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                      feedFilter === tab.id
                        ? 'bg-[#0B1324] dark:bg-white text-white dark:text-[#0B1324] border-transparent'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredFeedPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <EmptyStateIllustration variant="feed" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    No posts match this filter yet. Explore communities or publish the first post!
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('explore')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Explore Communities
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredFeedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onOpenCommunity={handleOpenCommunity}
                      onOpenMember={handleOpenMember}
                      onRequireAuth={handleSignIn}
                      onRefresh={loadBootstrap}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'explore' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
                    Explore Communities
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Discover circles by profession, creative craft, or shared curiosity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (currentUser ? setShowCreateCommunity(true) : handleSignIn())}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create Community
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search communities, topics, tags..."
                  value={exploreQuery}
                  onChange={(e) => setExploreQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['All', ...COMMUNITY_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setExploreCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                      exploreCategory === cat
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {filteredCommunities.map((circle) => (
                  <CommunityCard
                    key={circle.id}
                    circle={circle}
                    onOpen={() => handleOpenCommunity(circle.id)}
                    onJoin={() => handleJoinCommunity(circle.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {view === 'my-circles' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
                    My Circles
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Communities you have joined or created.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (currentUser ? setShowCreateCommunity(true) : handleSignIn())}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create Community
                </button>
              </div>

              {communities.filter((c) => c.membership).length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <EmptyStateIllustration variant="circles" />
                  <p className="text-sm text-slate-500">
                    You have not joined any circles yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('explore')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Discover Circles
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-5">
                  {communities
                    .filter((c) => c.membership)
                    .map((circle) => (
                      <CommunityCard
                        key={circle.id}
                        circle={circle}
                        onOpen={() => handleOpenCommunity(circle.id)}
                        onJoin={() => handleJoinCommunity(circle.id)}
                      />
                    ))}
                </div>
              )}
            </div>
          )}

          {view === 'community' && selectedCommunity && (
            <CommunityDetailView
              community={selectedCommunity}
              posts={posts}
              events={events}
              resources={resources}
              currentUser={currentUser}
              onBack={() => setView('explore')}
              onOpenComposePost={(cid) => {
                setComposeCommunityId(cid);
                setShowCreatePost(true);
              }}
              onOpenMember={handleOpenMember}
              onStartMessage={handleStartMessage}
              onRequireAuth={handleSignIn}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'messages' && (
            <MessagesView
              currentUser={currentUser}
              members={members}
              initialConversationId={activeConversationId}
              onRequireAuth={handleSignIn}
            />
          )}

          {view === 'events' && (
            <EventsView
              events={events}
              communities={communities}
              currentUser={currentUser}
              onRequireAuth={handleSignIn}
              onOpenCommunity={handleOpenCommunity}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'opportunities' && (
            <OpportunitiesView
              opportunities={opportunities}
              communities={communities}
              currentUser={currentUser}
              onRequireAuth={handleSignIn}
              onOpenMember={handleOpenMember}
              onStartMessage={handleStartMessage}
              onTailorCv={(oppId) => {
                setCvOpportunityId(oppId);
                setView('cv-studio');
              }}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'cv-studio' && (
            <CvStudioView
              currentUser={currentUser}
              opportunities={opportunities}
              preselectedOpportunityId={cvOpportunityId}
              onRequireAuth={handleSignIn}
              onRefreshProfile={loadBootstrap}
            />
          )}

          {view === 'connect' && (
            <CircleConnectView
              members={members}
              currentUser={currentUser}
              onOpenMember={handleOpenMember}
              onStartMessage={handleStartMessage}
              onRequireAuth={handleSignIn}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'bookmarks' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
                Saved Bookmarks
              </h1>
              {posts.filter((p) => p.bookmarked).length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <EmptyStateIllustration variant="bookmarks" />
                  <div className="font-display font-semibold text-sm text-[#0B1324] dark:text-white">
                    No saved bookmarks yet
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Save posts, design critiques, and learning guides to revisit them here anytime.
                  </p>
                </div>
              ) : (
                posts
                  .filter((p) => p.bookmarked)
                  .map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onOpenCommunity={handleOpenCommunity}
                      onOpenMember={handleOpenMember}
                      onRequireAuth={handleSignIn}
                      onRefresh={loadBootstrap}
                    />
                  ))
              )}
            </div>
          )}

          {view === 'notifications' && (
            <NotificationsView
              currentUser={currentUser}
              onRequireAuth={handleSignIn}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'profile' && (viewedMember || currentUser) && (
            <ProfileView
              member={(viewedMember || currentUser)!}
              isOwnProfile={!viewedMember || viewedMember.id === currentUser?.id}
              currentUser={currentUser}
              communities={communities}
              posts={posts}
              onFollow={handleFollowMember}
              onStartMessage={handleStartMessage}
              onOpenCommunity={handleOpenCommunity}
              onOpenSettings={() => setView('settings')}
              onOpenCvStudio={() => {
                setCvOpportunityId(null);
                setView('cv-studio');
              }}
              onRequireAuth={handleSignIn}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'profile' && !viewedMember && !currentUser && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
              <h2 className="font-display text-xl font-bold">Your Careerfold Profile</h2>
              <p className="text-sm text-slate-500">
                Sign in with Google to customize your profile, skills, and earned badges.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          )}

          {view === 'settings' && (
            <SettingsView
              currentUser={currentUser}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              onRequireAuth={handleSignIn}
              onRefresh={loadBootstrap}
            />
          )}

          {view === 'admin' && currentUser?.role === 'admin' && (
            <AdminDashboardView onRefresh={loadBootstrap} />
          )}
        </main>

        {/* Right Discovery Rail */}
        <aside className="hidden xl:block w-80 shrink-0 py-6 space-y-5">
          {/* Suggested Communities */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0B1324] dark:text-white">
                Suggested Circles
              </h2>
              <button
                type="button"
                onClick={() => setView('explore')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            <div className="space-y-3">
              {(suggestedCommunities.length > 0 ? suggestedCommunities : communities.slice(0, 3)).map(
                (c) => (
                  <div key={c.id} className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenCommunity(c.id)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-[#0B1324] dark:text-white truncate hover:underline">
                        {c.name}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {c.category} · {c.memberCount} members
                      </div>
                    </button>
                    {!c.membership && (
                      <button
                        type="button"
                        onClick={() => handleJoinCommunity(c.id)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] bg-[#1D4ED8]/10 rounded-md hover:bg-[#1D4ED8]/15 shrink-0 cursor-pointer"
                      >
                        Join
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          </div>

          {/* CircleConnect Quick Picks */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0B1324] dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#1D4ED8]" /> Peer Connect
              </h2>
              <button
                type="button"
                onClick={() => setView('connect')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Directory
              </button>
            </div>
            <div className="space-y-3">
              {members
                .filter((m) => m.id !== currentUser?.id)
                .slice(0, 3)
                .map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleOpenMember(m.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <Avatar name={m.name} src={m.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{m.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{m.profession}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFollowMember(m.id)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
                    >
                      {m.isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Weekly Leaderboard */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="font-display font-bold text-sm text-[#0B1324] dark:text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" /> Top Contributors
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaderboard.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleOpenMember(m.id)}
                  className="w-full py-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-900/40 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs text-slate-400 w-4 tabular-nums">
                      {idx + 1}.
                    </span>
                    <Avatar name={m.name} src={m.avatarUrl} size="xs" />
                    <span className="text-xs font-medium truncate">{m.name}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#059669] tabular-nums shrink-0">
                    {m.points} pts
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation (<lg) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around">
        {[
          { id: 'home' as AppView, label: 'Home', icon: Home },
          { id: 'explore' as AppView, label: 'Explore', icon: Compass },
          { id: 'messages' as AppView, label: 'Messages', icon: MessageSquare },
          { id: 'events' as AppView, label: 'Events', icon: Calendar },
          { id: 'opportunities' as AppView, label: 'Jobs', icon: Briefcase },
        ].map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                active ? 'text-[#1D4ED8]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Create Post Modal */}
      {showCreatePost && currentUser && (
        <CreatePostModal
          communities={communities}
          initialCommunityId={composeCommunityId}
          onClose={() => {
            setShowCreatePost(false);
            setComposeCommunityId(null);
          }}
          onCreated={loadBootstrap}
        />
      )}

      {/* Create Community Modal */}
      {showCreateCommunity && currentUser && (
        <CreateCommunityModal
          onClose={() => setShowCreateCommunity(false)}
          onCreated={async (newId) => {
            setShowCreateCommunity(false);
            await loadBootstrap();
            handleOpenCommunity(newId);
          }}
        />
      )}
    </div>
  );
}

function CommunityCard({
  circle,
  onOpen,
  onJoin,
}: {
  circle: CommunityItem;
  onOpen: () => void;
  onJoin: () => void;
}) {
  return (
    <article className="group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
      <div onClick={onOpen} className="cursor-pointer">
        <CoverImage
          src={circle.coverUrl}
          alt={circle.name}
          accentColor={circle.accentColor}
          className="h-36 w-full"
        />
        <div className="p-5 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>{circle.category}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{circle.privacy}</span>
          </div>
          <h3 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
            {circle.name}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {circle.description}
          </p>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 tabular-nums">{circle.memberCount} members</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
          >
            Open
          </button>
          {!circle.membership && (
            <button
              type="button"
              onClick={onJoin}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
            >
              {circle.privacy === 'public' ? 'Join' : 'Request'}
            </button>
          )}
          {circle.membership?.status === 'pending' && (
            <span className="text-xs font-medium text-amber-600">Requested</span>
          )}
          {circle.membership?.status === 'approved' && (
            <span className="text-xs font-medium text-[#059669]">Joined</span>
          )}
        </div>
      </div>
    </article>
  );
}

function CreatePostModal({
  communities,
  initialCommunityId,
  onClose,
  onCreated,
}: {
  communities: CommunityItem[];
  initialCommunityId: number | null;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const joined = communities.filter((c) => c.membership?.status === 'approved');
  const selectable = joined.length > 0 ? joined : communities.filter((c) => c.privacy === 'public');

  const [communityId, setCommunityId] = useState<number>(
    initialCommunityId || selectable[0]?.id || 0
  );
  const [postType, setPostType] = useState<PostItem['postType']>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCircle = communities.find((c) => c.id === communityId);
  const canAnnounce =
    selectedCircle?.membership?.role === 'owner' ||
    selectedCircle?.membership?.role === 'moderator';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      // Auto-join public community if user hasn't joined yet
      if (selectedCircle && !selectedCircle.membership && selectedCircle.privacy === 'public') {
        await apiFetch(`/api/communities/${communityId}/join`, { method: 'POST' });
      }
      await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          communityId,
          postType,
          title,
          content,
          mediaUrl: postType === 'image' ? mediaUrl : undefined,
          linkUrl: postType === 'link' ? linkUrl : undefined,
          pollOptions: postType === 'poll' ? pollOptions : undefined,
        }),
      });
      await onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1324]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold">Publish to a Circle</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Community</label>
            <select
              value={communityId}
              onChange={(e) => setCommunityId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {selectable.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Post Format</label>
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value as any)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="text">Discussion</option>
              <option value="question">Question &amp; Answer</option>
              <option value="poll">Community Poll</option>
              <option value="image">Image Showcase</option>
              <option value="link">Share Link</option>
              {canAnnounce && <option value="announcement">Pinned Announcement</option>}
            </select>
          </div>
        </div>

        <input
          type="text"
          required
          placeholder="Give your post a clear headline..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />

        <textarea
          rows={4}
          required
          placeholder="Share context, feedback requests, or ideas..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        />

        {postType === 'image' && (
          <input
            type="url"
            placeholder="Image URL (https://...)"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        )}

        {postType === 'link' && (
          <input
            type="url"
            required
            placeholder="https://..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        )}

        {postType === 'poll' && (
          <div className="space-y-2">
            <label className="block text-xs font-medium">Poll Options</label>
            {pollOptions.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                required
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => {
                  const next = [...pollOptions];
                  next[idx] = e.target.value;
                  setPollOptions(next);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            ))}
            {pollOptions.length < 5 && (
              <button
                type="button"
                onClick={() => setPollOptions([...pollOptions, ''])}
                className="text-xs font-semibold text-[#1D4ED8] cursor-pointer"
              >
                + Add option
              </button>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Publishing...' : 'Publish Post'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CreateCommunityModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (communityId: number) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(COMMUNITY_CATEGORIES[0]);
  const [privacy, setPrivacy] = useState<'public' | 'private' | 'hidden'>('public');
  const [tagsText, setTagsText] = useState('');
  const [ruleTitle, setRuleTitle] = useState('Be respectful and constructive');
  const [ruleDesc, setRuleDesc] = useState('Keep feedback actionable and welcoming for all skill levels.');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ community: { id: number } }>('/api/communities', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          category,
          privacy,
          tags: tagsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          rules: ruleTitle.trim() ? [{ title: ruleTitle.trim(), description: ruleDesc.trim() }] : [],
        }),
      });
      await onCreated(res.community.id);
    } catch (err: any) {
      setError(err.message || 'Could not create community.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1324]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold">Launch a New Community</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium mb-1">Community Name</label>
          <input
            type="text"
            required
            placeholder="e.g. African Product Designers"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {COMMUNITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Privacy</label>
            <select
              value={privacy}
              onChange={(e) => setPrivacy(e.target.value as any)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="public">Public — Anyone can discover and join</option>
              <option value="private">Private — Approval required</option>
              <option value="hidden">Hidden — Invite-only</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Description</label>
          <textarea
            rows={3}
            required
            placeholder="Who is this community for and what will members build or learn together?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
          <input
            type="text"
            placeholder="e.g. Figma, Design Systems, Critique"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Starter Rule Title</label>
            <input
              type="text"
              value={ruleTitle}
              onChange={(e) => setRuleTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Starter Rule Description</label>
            <input
              type="text"
              value={ruleDesc}
              onChange={(e) => setRuleDesc(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Creating...' : 'Publish Community'}
          </button>
        </div>
      </form>
    </div>
  );
}
