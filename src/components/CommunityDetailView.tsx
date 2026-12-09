import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  ExternalLink,
  Lock,
  Plus,
  Shield,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CommunityItem,
  CommunityMembership,
  CommunityRule,
  EventItem,
  PostItem,
  ResourceItem,
  UserProfile,
} from '../types';
import { apiFetch } from '../lib/api';
import { Avatar, CoverImage } from './Avatar';
import { PostCard } from './PostCard';

interface CommunityDetailViewProps {
  community: CommunityItem;
  posts: PostItem[];
  events: EventItem[];
  resources: ResourceItem[];
  currentUser: UserProfile | null;
  onBack: () => void;
  onOpenComposePost: (communityId: number) => void;
  onOpenMember: (userId: number) => void;
  onStartMessage: (userId: number) => void;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

interface CommunityMemberDetail {
  membershipId: number;
  role: 'owner' | 'moderator' | 'member';
  status: 'approved' | 'pending' | 'suspended';
  joinedAt: string;
  user: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profession: string;
    points: number;
  };
}

export function CommunityDetailView({
  community,
  posts,
  events,
  resources,
  currentUser,
  onBack,
  onOpenComposePost,
  onOpenMember,
  onStartMessage,
  onRequireAuth,
  onRefresh,
}: CommunityDetailViewProps) {
  const [tab, setTab] = useState<'discussions' | 'events' | 'resources' | 'members' | 'manage'>(
    'discussions'
  );
  const [members, setMembers] = useState<CommunityMemberDetail[]>([]);
  const [myMembership, setMyMembership] = useState<CommunityMembership | null>(
    community.membership ?? null
  );
  const [busyMembership, setBusyMembership] = useState(false);

  // Resource creation state
  const [showAddResource, setShowAddResource] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resType, setResType] = useState<'template' | 'guide' | 'pdf' | 'video' | 'link'>('guide');
  const [resUrl, setResUrl] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  // Manage community state
  const [editDesc, setEditDesc] = useState(community.description || '');
  const [editPrivacy, setEditPrivacy] = useState(community.privacy);
  const [editRules, setEditRules] = useState<CommunityRule[]>(
    Array.isArray(community.rules) ? community.rules : []
  );
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [manageMessage, setManageMessage] = useState<string | null>(null);

  const loadDetails = async () => {
    try {
      const data = await apiFetch<{
        community: CommunityItem;
        myMembership: CommunityMembership | null;
        members: CommunityMemberDetail[];
      }>(`/api/communities/${community.id}/details`);
      setMembers(Array.isArray(data?.members) ? data.members : []);
      setMyMembership(data?.myMembership ?? null);
    } catch {
      // keep existing safe defaults
    }
  };

  useEffect(() => {
    setTab('discussions');
    setMembers([]);
    setMyMembership(community.membership ?? null);
    setEditDesc(community.description || '');
    setEditPrivacy(community.privacy);
    setEditRules(Array.isArray(community.rules) ? community.rules : []);
    loadDetails();
  }, [community.id]);

  const isApprovedMember = myMembership?.status === 'approved';
  const isOwnerOrMod =
    myMembership?.role === 'owner' ||
    myMembership?.role === 'moderator' ||
    currentUser?.role === 'admin';

  const handleJoinOrLeave = async () => {
    if (!currentUser) return onRequireAuth();
    setBusyMembership(true);
    try {
      if (myMembership) {
        await apiFetch(`/api/communities/${community.id}/leave`, { method: 'POST' });
      } else {
        await apiFetch(`/api/communities/${community.id}/join`, { method: 'POST' });
      }
      await onRefresh();
      await loadDetails();
    } catch {
      // handled gracefully
    } finally {
      setBusyMembership(false);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setResError(null);
    try {
      await apiFetch('/api/resources', {
        method: 'POST',
        body: JSON.stringify({
          communityId: community.id,
          title: resTitle,
          description: resDesc,
          resourceType: resType,
          url: resUrl,
        }),
      });
      setResTitle('');
      setResDesc('');
      setResUrl('');
      setShowAddResource(false);
      await onRefresh();
    } catch (err: any) {
      setResError(err.message || 'Failed to add resource.');
    }
  };

  const handleManageMember = async (
    targetUserId: number,
    action: 'approve' | 'reject' | 'promote' | 'demote' | 'remove'
  ) => {
    await apiFetch(`/api/communities/${community.id}/members/${targetUserId}/manage`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    await loadDetails();
    await onRefresh();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setManageMessage(null);
    await apiFetch(`/api/communities/${community.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        description: editDesc,
        privacy: editPrivacy,
        rules: editRules,
      }),
    });
    setManageMessage('Community settings updated.');
    await onRefresh();
  };

  const safePosts = Array.isArray(posts) ? posts : [];
  const safeEvents = Array.isArray(events) ? events : [];
  const safeResources = Array.isArray(resources) ? resources : [];
  const safeMembers = Array.isArray(members) ? members : [];
  const safeRules = Array.isArray(community.rules) ? community.rules : [];
  const safeTags = Array.isArray(community.tags) ? community.tags : [];

  const communityPosts = safePosts.filter((p) => p.communityId === community.id);
  const communityEvents = safeEvents.filter((e) => e.communityId === community.id);
  const communityResources = safeResources.filter((r) => r.communityId === community.id);
  const approvedMembers = safeMembers.filter((m) => m.status === 'approved');
  const pendingMembers = safeMembers.filter((m) => m.status === 'pending');

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0B1324] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to communities
      </button>

      {/* Community Banner Card */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <CoverImage
          src={community.coverUrl}
          alt={community.name}
          accentColor={community.accentColor}
          className="h-48 sm:h-56 w-full"
        />
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{community.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 capitalize">
                  {community.privacy !== 'public' && <Lock className="w-3 h-3" />}
                  {community.privacy} circle
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                  {community.memberCount} members
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
                {community.name}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {isApprovedMember && (
                <button
                  type="button"
                  onClick={() => onOpenComposePost(community.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> New Post
                </button>
              )}
              {myMembership?.role !== 'owner' && (
                <button
                  type="button"
                  onClick={handleJoinOrLeave}
                  disabled={busyMembership}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    myMembership
                      ? 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      : 'border-[#1D4ED8] bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                  }`}
                >
                  {myMembership ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>{myMembership.status === 'pending' ? 'Requested' : 'Joined'}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>{community.privacy === 'public' ? 'Join Circle' : 'Request Invite'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {community.description}
          </p>

          {safeTags.length > 0 && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Topics: {safeTags.join(' · ')}
            </div>
          )}

          {/* Tab Navigation */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'discussions' as const, label: `Discussions (${communityPosts.length})` },
                { id: 'events' as const, label: `Events (${communityEvents.length})` },
                { id: 'resources' as const, label: `Resources (${communityResources.length})` },
                { id: 'members' as const, label: `Members (${approvedMembers.length})` },
                ...(isOwnerOrMod ? [{ id: 'manage' as const, label: 'Manage' }] : []),
              ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0B1324] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'discussions' && (
        <div className="space-y-4">
          {safeRules.length > 0 && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="font-display text-sm font-bold text-[#0B1324] dark:text-white mb-2">
                Circle Guidelines
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {safeRules.map((r, idx) => (
                  <div key={idx} className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-[#0B1324] dark:text-white">
                      {idx + 1}. {r.title}:{' '}
                    </span>
                    {r.description}
                  </div>
                ))}
              </div>
            </div>
          )}

          {communityPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No discussions yet in {community.name}.
              </p>
              {isApprovedMember && (
                <button
                  type="button"
                  onClick={() => onOpenComposePost(community.id)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
                >
                  Start First Discussion
                </button>
              )}
            </div>
          ) : (
            communityPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                canModerate={isOwnerOrMod}
                onOpenCommunity={() => {}}
                onOpenMember={onOpenMember}
                onRequireAuth={onRequireAuth}
                onRefresh={onRefresh}
              />
            ))
          )}
        </div>
      )}

      {tab === 'events' && (
        <div className="space-y-4">
          {communityEvents.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              No upcoming events scheduled in this circle yet.
            </div>
          ) : (
            communityEvents.map((ev) => (
              <div
                key={ev.id}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-[#1D4ED8] font-medium flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(ev.eventDate).toLocaleString()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{ev.attendanceMode}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{ev.description}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Venue/Link: {ev.venueOrLink} · {ev.goingCount} attending
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'resources' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1324] dark:text-white">
              Shared Learning &amp; Project Resources
            </h2>
            {isApprovedMember && (
              <button
                type="button"
                onClick={() => setShowAddResource((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Share Resource
              </button>
            )}
          </div>

          {showAddResource && (
            <form
              onSubmit={handleAddResource}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              {resError && <p className="text-xs text-rose-600">{resError}</p>}
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Resource title (e.g. UI Kit or Study Guide)"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as any)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="guide">Guide / Tutorial</option>
                  <option value="template">Design Template</option>
                  <option value="pdf">PDF Document</option>
                  <option value="video">Video</option>
                  <option value="link">Website Link</option>
                </select>
              </div>
              <input
                type="url"
                required
                placeholder="https://..."
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <textarea
                rows={2}
                required
                placeholder="Brief summary of why this helps members..."
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddResource(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
                >
                  Publish Resource
                </button>
              </div>
            </form>
          )}

          {communityResources.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              No resources shared yet.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {communityResources.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-[#1D4ED8]/50 transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs text-[#1D4ED8] font-medium flex items-center justify-between">
                      <span className="capitalize inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" /> {r.resourceType}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="font-display font-semibold text-sm text-[#0B1324] dark:text-white mt-2">
                      {r.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {r.description}
                    </p>
                  </div>
                  <div className="text-xs text-slate-400">Shared by {r.uploader.name}</div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="grid sm:grid-cols-2 gap-4">
          {approvedMembers.map((m) => (
            <div
              key={m.membershipId}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => onOpenMember(m.user.id)}
                className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
              >
                <Avatar name={m.user.name} src={m.user.avatarUrl} size="md" />
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#0B1324] dark:text-white truncate">
                    {m.user.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {m.role !== 'member' ? `${m.role} · ` : ''}
                    {m.user.profession || `@${m.user.username}`}
                  </div>
                </div>
              </button>
              {currentUser && currentUser.id !== m.user.id && (
                <button
                  type="button"
                  onClick={() => onStartMessage(m.user.id)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  Message
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'manage' && isOwnerOrMod && (
        <div className="space-y-6">
          {pendingMembers.length > 0 && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1D4ED8]" /> Pending Membership Requests (
                {pendingMembers.length})
              </h3>
              {pendingMembers.map((m) => (
                <div
                  key={m.membershipId}
                  className="flex items-center justify-between gap-3 py-2 border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={m.user.name} src={m.user.avatarUrl} size="sm" />
                    <div>
                      <div className="text-sm font-semibold">{m.user.name}</div>
                      <div className="text-xs text-slate-500">{m.user.profession || m.user.username}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleManageMember(m.user.id, 'approve')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#059669] rounded-lg cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleManageMember(m.user.id, 'reject')}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 rounded-lg cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#1D4ED8]" /> Role &amp; Moderator Management
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {approvedMembers.map((m) => (
                <div key={m.membershipId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={m.user.name} src={m.user.avatarUrl} size="sm" />
                    <div>
                      <div className="text-sm font-medium">{m.user.name}</div>
                      <div className="text-xs text-slate-500 capitalize">{m.role}</div>
                    </div>
                  </div>
                  {m.role !== 'owner' && (
                    <div className="flex items-center gap-2">
                      {m.role === 'member' ? (
                        <button
                          type="button"
                          onClick={() => handleManageMember(m.user.id, 'promote')}
                          className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                        >
                          Make Moderator
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleManageMember(m.user.id, 'demote')}
                          className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                        >
                          Remove Mod
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleManageMember(m.user.id, 'remove')}
                        className="px-2.5 py-1 text-xs text-rose-600 border border-rose-200 rounded-lg cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveSettings}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white">
              Edit Details, Privacy &amp; Rules
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Privacy Setting
              </label>
              <select
                value={editPrivacy}
                onChange={(e) => setEditPrivacy(e.target.value as any)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="public">Public — Anyone can discover and join</option>
                <option value="private">Private — Requires approval</option>
                <option value="hidden">Hidden — Invite-only visibility</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Community Rules ({editRules.length})
              </label>
              {editRules.map((rule, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900"
                >
                  <div>
                    <span className="font-semibold">{rule.title}:</span> {rule.description}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditRules(editRules.filter((_, idx) => idx !== i))}
                    className="text-rose-600 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Rule title"
                  value={newRuleTitle}
                  onChange={(e) => setNewRuleTitle(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newRuleTitle.trim() && newRuleDesc.trim()) {
                      setEditRules([...editRules, { title: newRuleTitle.trim(), description: newRuleDesc.trim() }]);
                      setNewRuleTitle('');
                      setNewRuleDesc('');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Add Rule
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {manageMessage ? (
                <span className="text-xs text-[#059669] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {manageMessage}
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
