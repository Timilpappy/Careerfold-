import { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Check,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  MessageSquare,
  Moon,
  Palette,
  ShieldAlert,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  CommunityItem,
  MemberDirectoryItem,
  NotificationItem,
  PostItem,
  UserProfile,
} from '../types';
import { apiFetch, formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';
import { EmptyStateIllustration } from './EmptyStateIllustration';
import { PostCard } from './PostCard';

export const PROFILE_BANNER_THEMES: {
  key: string;
  label: string;
  gradient: string;
  accent: string;
}[] = [
  {
    key: 'theme:cobalt-grid',
    label: 'Cobalt Blueprint',
    gradient: 'linear-gradient(125deg, #0B1324 0%, #1D4ED8 55%, #1E40AF 100%)',
    accent: '#60A5FA',
  },
  {
    key: 'theme:emerald-horizon',
    label: 'Emerald Horizon',
    gradient: 'linear-gradient(125deg, #0B1324 0%, #065F46 55%, #059669 100%)',
    accent: '#34D399',
  },
  {
    key: 'theme:midnight-slate',
    label: 'Midnight Slate',
    gradient: 'linear-gradient(125deg, #090E1A 0%, #1E293B 55%, #334155 100%)',
    accent: '#94A3B8',
  },
  {
    key: 'theme:amber-studio',
    label: 'Warm Studio',
    gradient: 'linear-gradient(125deg, #1E1B4B 0%, #92400E 55%, #D97706 100%)',
    accent: '#FBBF24',
  },
  {
    key: 'theme:ocean-slate',
    label: 'Ocean Signal',
    gradient: 'linear-gradient(125deg, #0B1324 0%, #0369A1 55%, #0284C7 100%)',
    accent: '#38BDF8',
  },
  {
    key: 'theme:editorial-plum',
    label: 'Editorial Plum',
    gradient: 'linear-gradient(125deg, #0B1324 0%, #4C1D95 55%, #7C3AED 100%)',
    accent: '#C4B5FD',
  },
];

function getBannerTheme(coverUrl?: string | null) {
  return (
    PROFILE_BANNER_THEMES.find((t) => t.key === coverUrl) ||
    PROFILE_BANNER_THEMES[0]
  );
}

interface ProfileViewProps {
  member: MemberDirectoryItem | UserProfile;
  isOwnProfile: boolean;
  currentUser: UserProfile | null;
  communities: CommunityItem[];
  posts: PostItem[];
  onFollow: (id: number) => void;
  onStartMessage: (id: number) => void;
  onOpenCommunity: (id: number) => void;
  onOpenSettings: () => void;
  onOpenCvStudio: () => void;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

export function ProfileView({
  member,
  isOwnProfile,
  currentUser,
  communities,
  posts,
  onFollow,
  onStartMessage,
  onOpenCommunity,
  onOpenSettings,
  onOpenCvStudio,
  onRequireAuth,
  onRefresh,
}: ProfileViewProps) {
  const memberPosts = posts.filter((p) => p.authorId === member.id);
  const badges = 'badges' in member ? member.badges : [];
  const isFollowing = 'isFollowing' in member ? member.isFollowing : false;

  const [bannerPickerOpen, setBannerPickerOpen] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const activeBanner = getBannerTheme(member.coverUrl);

  const handleSelectBanner = async (themeKey: string) => {
    setSavingBanner(true);
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({ coverUrl: themeKey }),
      });
      await onRefresh();
      setBannerPickerOpen(false);
    } finally {
      setSavingBanner(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div
          className="relative h-36 sm:h-44 w-full overflow-hidden"
          style={{ background: activeBanner.gradient }}
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
            viewBox="0 0 600 180"
            preserveAspectRatio="none"
            fill="none"
          >
            <circle cx="510" cy="40" r="90" stroke={activeBanner.accent} strokeWidth="1.2" />
            <circle cx="510" cy="40" r="52" stroke={activeBanner.accent} strokeWidth="1" strokeDasharray="5 5" />
            <path d="M0 140C160 110 290 165 600 120" stroke={activeBanner.accent} strokeWidth="1.2" />
          </svg>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B1324]/45 via-transparent to-transparent pointer-events-none"
          />

          {isOwnProfile && (
            <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => setBannerPickerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0B1324]/75 hover:bg-[#0B1324]/95 text-white backdrop-blur-sm border border-white/15 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{bannerPickerOpen ? 'Close Banners' : 'Banner Style'}</span>
              </button>
              {bannerPickerOpen && (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-xl w-64 space-y-2 z-10">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Choose Profile Banner</span>
                    {savingBanner && <span className="text-[#1D4ED8]">Saving...</span>}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PROFILE_BANNER_THEMES.map((theme) => {
                      const selected = activeBanner.key === theme.key;
                      return (
                        <button
                          key={theme.key}
                          type="button"
                          disabled={savingBanner}
                          onClick={() => handleSelectBanner(theme.key)}
                          title={theme.label}
                          className={`group relative h-10 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                            selected
                              ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/30'
                              : 'border-transparent hover:border-slate-300'
                          }`}
                          style={{ background: theme.gradient }}
                        >
                          {selected && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
            <div className="flex items-end gap-4">
              <div className="ring-4 ring-white dark:ring-[#111827] rounded-full">
                <Avatar name={member.name} src={member.avatarUrl} size="xl" />
              </div>
              <div className="pt-10 sm:pt-0">
                <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
                  {member.name}
                </h1>
                <p className="text-sm text-slate-500">
                  @{member.username}
                  {member.profession ? ` · ${member.profession}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenCvStudio}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> AI CV Studio
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-4 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => (currentUser ? onStartMessage(member.id) : onRequireAuth())}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </button>
                  <button
                    type="button"
                    onClick={() => onFollow(member.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                      isFollowing
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" /> Follow
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {member.bio && (
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
              {member.bio}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            {member.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {member.location}
              </span>
            )}
            {member.website && (
              <a
                href={member.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
              >
                <Globe className="w-3.5 h-3.5" /> {member.website} <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <span className="font-mono tabular-nums font-semibold text-[#0B1324] dark:text-white">
              {member.points} contribution points
            </span>
          </div>

          {(member.skills.length > 0 || member.interests.length > 0) && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              {member.skills.length > 0 && (
                <div>
                  <span className="font-semibold text-[#0B1324] dark:text-white">Skills: </span>
                  {member.skills.join(' · ')}
                </div>
              )}
              {member.interests.length > 0 && (
                <div>
                  <span className="font-semibold text-[#0B1324] dark:text-white">Interests: </span>
                  {member.interests.join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recognition Badges */}
      {badges.length > 0 && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#0B1324] dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-[#059669]" /> Earned Badges
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50"
              >
                <div className="font-semibold text-sm text-[#0B1324] dark:text-white">
                  {b.badgeName}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Joined Circles (Own Profile) */}
      {isOwnProfile && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
            Joined Circles
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {communities
              .filter((c) => c.membership?.status === 'approved')
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpenCommunity(c.id)}
                  className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50 transition-colors cursor-pointer"
                >
                  <div className="font-semibold text-sm text-[#0B1324] dark:text-white">
                    {c.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {c.category} · <span className="capitalize">{c.membership?.role}</span>
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Published Posts */}
      <div className="space-y-4">
        <h2 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
          Published Discussions ({memberPosts.length})
        </h2>
        {memberPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
            No published posts yet.
          </div>
        ) : (
          memberPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onOpenCommunity={onOpenCommunity}
              onOpenMember={() => {}}
              onRequireAuth={onRequireAuth}
              onRefresh={onRefresh}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface NotificationsViewProps {
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

export function NotificationsView({
  currentUser,
  onRequireAuth,
  onRefresh,
}: NotificationsViewProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setItems(Array.isArray(data?.notifications) ? data.notifications : []);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [currentUser?.id]);

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
        <Bell className="w-8 h-8 text-[#1D4ED8] mx-auto" />
        <h2 className="font-display text-xl font-bold">Notifications</h2>
        <p className="text-sm text-slate-500">Sign in to view activity updates across your circles.</p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  const handleMarkAllRead = async () => {
    await apiFetch('/api/notifications/read', { method: 'POST' });
    await load();
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
          Notifications
        </h1>
        {items.some((i) => !i.isRead) && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {loading && items.length === 0 && (
          <div className="p-4 space-y-4 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-start justify-between gap-4 py-1">
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-3/4 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="h-3 w-12 rounded bg-slate-100 dark:bg-slate-800/70 shrink-0" />
              </div>
            ))}
          </div>
        )}
        {!loading && items.length === 0 && (
          <div className="p-10 text-center space-y-3">
            <EmptyStateIllustration variant="notifications" />
            <div className="font-display font-semibold text-sm text-[#0B1324] dark:text-white">
              You are all caught up
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Activity from likes, comments, follows, Careerfold Meet reminders, and messages appears
              here.
            </p>
          </div>
        )}
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-4 flex items-start justify-between gap-4 ${
              !n.isRead ? 'bg-[#1D4ED8]/5 dark:bg-[#1D4ED8]/15' : ''
            }`}
          >
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[#0B1324] dark:text-white">
                {n.title}
                {!n.isRead && (
                  <span className="ml-2 text-[11px] font-medium text-[#1D4ED8]">Unread</span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">{n.body}</p>
            </div>
            <span className="text-xs text-slate-400 tabular-nums shrink-0">
              {formatRelativeTime(n.createdAt)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface SettingsViewProps {
  currentUser: UserProfile | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

export function SettingsView({
  currentUser,
  darkMode,
  onToggleDarkMode,
  onRequireAuth,
  onRefresh,
}: SettingsViewProps) {
  const [name, setName] = useState(currentUser?.name || '');
  const [username, setUsername] = useState(currentUser?.username || '');
  const [profession, setProfession] = useState(currentUser?.profession || '');
  const [location, setLocation] = useState(currentUser?.location || '');
  const [website, setWebsite] = useState(currentUser?.website || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [coverUrl, setCoverUrl] = useState(currentUser?.coverUrl || 'theme:cobalt-grid');
  const [skillsText, setSkillsText] = useState(currentUser?.skills.join(', ') || '');
  const [interests, setInterests] = useState<string[]>(currentUser?.interests || []);
  const [notifPrefs, setNotifPrefs] = useState(
    currentUser?.notificationPrefs || {
      likes: true,
      comments: true,
      follows: true,
      messages: true,
      events: true,
      announcements: true,
    }
  );
  const [privacy, setPrivacy] = useState(
    currentUser?.privacySettings || {
      profileVisibility: 'public' as const,
      allowDirectMessages: 'everyone' as const,
      showOnlineStatus: true,
    }
  );
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-bold">Account Settings</h2>
        <p className="text-sm text-slate-500">Sign in to manage your profile and preferences.</p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError(null);
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          username,
          profession,
          location,
          website,
          bio,
          coverUrl,
          skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          interests,
          notificationPrefs: notifPrefs,
          privacySettings: privacy,
        }),
      });
      await onRefresh();
      setSaved(true);
    } catch (err: any) {
      setError(err.message || 'Failed to save changes.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
          Settings &amp; Preferences
        </h1>
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] rounded-lg cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
        </button>
      </div>

      {error && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-bold text-base">Profile Information</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Profession</label>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Website / Portfolio URL</label>
          <input
            type="url"
            placeholder="https://..."
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Skills (comma separated)</label>
          <input
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-2">Profile Header Banner</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {PROFILE_BANNER_THEMES.map((theme) => {
              const selected = coverUrl === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => setCoverUrl(theme.key)}
                  className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/8 dark:bg-[#1D4ED8]/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-8 h-6 rounded shrink-0"
                    style={{ background: theme.gradient }}
                  />
                  <span className="text-xs font-medium truncate text-[#0B1324] dark:text-white">
                    {theme.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Interests</label>
          <div className="flex flex-wrap gap-2">
            {COMMUNITY_CATEGORIES.map((cat) => {
              const active = interests.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setInterests(
                      active ? interests.filter((i) => i !== cat) : [...interests, cat]
                    )
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-bold text-base">Notification Controls</h2>
          {(
            [
              ['likes', 'Post likes and reactions'],
              ['comments', 'Comments and threaded replies'],
              ['follows', 'New followers'],
              ['messages', 'Private direct messages'],
              ['events', 'Upcoming Careerfold Meet reminders'],
              ['announcements', 'Pinned community announcements'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-sm cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">{label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[key]}
                onChange={(e) => setNotifPrefs({ ...notifPrefs, [key]: e.target.checked })}
              />
            </label>
          ))}
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-bold text-base">Privacy Controls</h2>
          <div>
            <label className="block text-xs font-medium mb-1">Profile Visibility</label>
            <select
              value={privacy.profileVisibility}
              onChange={(e) =>
                setPrivacy({ ...privacy, profileVisibility: e.target.value as any })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="public">Public to Careerfold</option>
              <option value="members">Shared circle members only</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Who can message you</label>
            <select
              value={privacy.allowDirectMessages}
              onChange={(e) =>
                setPrivacy({ ...privacy, allowDirectMessages: e.target.value as any })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="everyone">All Careerfold members</option>
              <option value="connections">Followers &amp; circle peers only</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        {saved ? (
          <span className="text-sm text-[#059669] inline-flex items-center gap-1.5 font-medium">
            <Check className="w-4 h-4" /> Settings saved
          </span>
        ) : (
          <span />
        )}
        <button
          type="submit"
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
        >
          Save Settings
        </button>
      </div>
    </form>
  );
}

interface AdminDashboardViewProps {
  onRefresh: () => Promise<void>;
}

export function AdminDashboardView({ onRefresh }: AdminDashboardViewProps) {
  const [data, setData] = useState<{
    stats: { users: number; communities: number; posts: number; events: number };
    reports: any[];
    users: any[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiFetch<any>('/api/admin/overview');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Unable to load platform admin console.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleReportAction = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    await load();
    await onRefresh();
  };

  const handleSuspendUser = async (id: number, suspend: boolean) => {
    await apiFetch(`/api/admin/users/${id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ suspend }),
    });
    await load();
  };

  if (error) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-rose-200 rounded-xl p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-96 max-w-full rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2"
            >
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-7 w-14 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#1D4ED8]" /> Platform Admin Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Monitor platform engagement, moderate reported content, and manage registered accounts.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Registered Users', data.stats.users],
          ['Communities', data.stats.communities],
          ['Published Posts', data.stats.posts],
          ['Scheduled Events', data.stats.events],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4"
          >
            <div className="text-xs text-slate-500">{label}</div>
            <div className="font-display text-2xl font-bold text-[#0B1324] dark:text-white mt-1 tabular-nums">
              {val}
            </div>
          </div>
        ))}
      </div>

      {/* Reports Queue */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="font-display font-bold text-base">Moderation Reports ({data.reports.length})</h2>
        {data.reports.length === 0 ? (
          <p className="text-xs text-slate-500">No reports submitted.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.reports.map((r) => (
              <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-[#0B1324] dark:text-white">
                    {r.targetType.toUpperCase()} #{r.targetId} · Status: {r.status}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Reason: {r.reason} (Reported by @{r.reporter.username})
                  </div>
                </div>
                {r.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'resolved')}
                      className="px-3 py-1 text-xs font-semibold text-white bg-rose-600 rounded-lg cursor-pointer"
                    >
                      Remove Content
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportAction(r.id, 'dismissed')}
                      className="px-3 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Registered Users Table */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display font-bold text-base">Registered Members</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Member</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Points</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#0B1324] dark:text-white">{u.name}</div>
                    <div className="text-slate-500">
                      @{u.username} · {u.email}
                    </div>
                  </td>
                  <td className="py-3 px-4 capitalize">{u.role}</td>
                  <td className="py-3 px-4 text-right tabular-nums">{u.points}</td>
                  <td className="py-3 px-4">
                    {u.isSuspended ? (
                      <span className="text-rose-600 font-medium">Suspended</span>
                    ) : (
                      <span className="text-[#059669] font-medium">Active</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleSuspendUser(u.id, !u.isSuspended)}
                        className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {u.isSuspended ? 'Reinstate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
