import { useState } from 'react';
import { Briefcase, ExternalLink, FileText, MessageSquare, Plus, Search, Sparkles, UserCheck, UserPlus } from 'lucide-react';
import { CommunityItem, MemberDirectoryItem, OpportunityItem, UserProfile } from '../types';
import { apiFetch, formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';
import { EmptyStateIllustration } from './EmptyStateIllustration';

interface OpportunitiesViewProps {
  opportunities: OpportunityItem[];
  communities: CommunityItem[];
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
  onOpenMember: (userId: number) => void;
  onStartMessage: (userId: number) => void;
  onTailorCv: (opportunityId: number) => void;
  onRefresh: () => Promise<void>;
}

export function OpportunitiesView({
  opportunities,
  communities,
  currentUser,
  onRequireAuth,
  onOpenMember,
  onStartMessage,
  onTailorCv,
  onRefresh,
}: OpportunitiesViewProps) {
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [companyOrCircle, setCompanyOrCircle] = useState('');
  const [opportunityType, setOpportunityType] = useState<OpportunityItem['opportunityType']>('collaboration');
  const [communityId, setCommunityId] = useState<string>('');
  const [location, setLocation] = useState('Remote');
  const [compensation, setCompensation] = useState('');
  const [description, setDescription] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onRequireAuth();
    setError(null);
    try {
      await apiFetch('/api/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          communityId: communityId ? Number(communityId) : null,
          title,
          companyOrCircle,
          opportunityType,
          location,
          compensation,
          description,
          applyUrl,
        }),
      });
      setShowCreate(false);
      setTitle('');
      setCompanyOrCircle('');
      setDescription('');
      setCompensation('');
      setApplyUrl('');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Could not post opportunity.');
    }
  };

  const filtered = opportunities.filter((o) =>
    typeFilter === 'all' ? true : o.opportunityType === typeFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
            Opportunity Board
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Freelance projects, roles, internships, collaborations, and mentorship openings across
            Careerfold.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (currentUser ? setShowCreate((s) => !s) : onRequireAuth())}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Post Opportunity
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All Openings' },
            { id: 'freelance', label: 'Freelance' },
            { id: 'job', label: 'Jobs' },
            { id: 'collaboration', label: 'Collaborations' },
            { id: 'mentorship', label: 'Mentorship' },
            { id: 'internship', label: 'Internships' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
              typeFilter === tab.id
                ? 'bg-[#0B1324] dark:bg-white text-white dark:text-[#0B1324] border-transparent'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-base">Share an Opportunity</h2>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Role or project title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <input
              type="text"
              required
              placeholder="Company, studio, or circle name"
              value={companyOrCircle}
              onChange={(e) => setCompanyOrCircle(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <select
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value as any)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="collaboration">Collaboration</option>
              <option value="freelance">Freelance</option>
              <option value="job">Full-Time / Part-Time Job</option>
              <option value="internship">Internship</option>
              <option value="mentorship">Mentorship</option>
            </select>
            <input
              type="text"
              placeholder="Location (e.g. Remote, Lagos)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <input
              type="text"
              placeholder="Compensation / Equity"
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <select
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="">All Careerfold Members</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="url"
              placeholder="External application link (optional)"
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Describe scope, expectations, and ideal collaborators..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Publish Opportunity
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <EmptyStateIllustration variant="feed" />
            <div className="font-display font-bold text-base text-[#0B1324] dark:text-white">
              {typeFilter === 'all'
                ? 'Opportunity Board is ready for new openings'
                : `No ${typeFilter} openings posted yet`}
            </div>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Be the first to share a freelance brief, job role, internship, mentorship cohort, or
              collaboration with Careerfold members.
            </p>
            <button
              type="button"
              onClick={() => (currentUser ? setShowCreate(true) : onRequireAuth())}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Post the First Opportunity
            </button>
          </div>
        ) : (
          filtered.map((opp) => (
          <article
            key={opp.id}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="capitalize font-medium text-[#1D4ED8]">
                    {opp.opportunityType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{opp.companyOrCircle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{opp.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatRelativeTime(opp.createdAt)}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B1324] dark:text-white mt-1">
                  {opp.title}
                </h3>
              </div>
              <div className="text-sm font-semibold text-[#059669] tabular-nums shrink-0">
                {opp.compensation}
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {opp.description}
            </p>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenMember(opp.poster.id)}
                className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
              >
                <Avatar name={opp.poster.name} src={opp.poster.avatarUrl} size="xs" />
                <span>Posted by {opp.poster.name}</span>
                {opp.community && <span className="text-slate-400">in {opp.community.name}</span>}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTailorCv(opp.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" /> Tailor CV
                </button>
                {currentUser && currentUser.id !== opp.poster.id && (
                  <button
                    type="button"
                    onClick={() => onStartMessage(opp.poster.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message Poster
                  </button>
                )}
                {opp.applyUrl && (
                  <a
                    href={opp.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
                  >
                    <Briefcase className="w-3.5 h-3.5" /> Apply <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </article>
          ))
        )}
      </div>
    </div>
  );
}

interface CircleConnectViewProps {
  members: MemberDirectoryItem[];
  currentUser: UserProfile | null;
  onOpenMember: (userId: number) => void;
  onStartMessage: (userId: number) => void;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

export function CircleConnectView({
  members,
  currentUser,
  onOpenMember,
  onStartMessage,
  onRequireAuth,
  onRefresh,
}: CircleConnectViewProps) {
  const [query, setQuery] = useState('');

  const handleFollow = async (memberId: number) => {
    if (!currentUser) return onRequireAuth();
    await apiFetch(`/api/members/${memberId}/follow`, { method: 'POST' });
    await onRefresh();
  };

  const computeMatchReasons = (member: MemberDirectoryItem): string[] => {
    if (!currentUser) return [];
    const memberInterests = Array.isArray(member.interests) ? member.interests : [];
    const memberSkills = Array.isArray(member.skills) ? member.skills : [];
    const myInterests = Array.isArray(currentUser.interests) ? currentUser.interests : [];
    const mySkills = Array.isArray(currentUser.skills) ? currentUser.skills : [];
    const sharedInterests = memberInterests.filter((i) => myInterests.includes(i));
    const sharedSkills = memberSkills.filter((s) => mySkills.includes(s));
    const reasons: string[] = [];
    if (sharedInterests.length > 0) reasons.push(`${sharedInterests.length} shared interest(s)`);
    if (sharedSkills.length > 0) reasons.push(`Skills: ${sharedSkills.slice(0, 2).join(', ')}`);
    return reasons;
  };

  const filtered = (Array.isArray(members) ? members : [])
    .filter((m) => m.id !== currentUser?.id)
    .filter((m) => {
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      const memberSkills = Array.isArray(m.skills) ? m.skills : [];
      const memberInterests = Array.isArray(m.interests) ? m.interests : [];
      return (
        m.name.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        (m.profession || '').toLowerCase().includes(q) ||
        memberSkills.some((s) => s.toLowerCase().includes(q)) ||
        memberInterests.some((i) => i.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => computeMatchReasons(b).length - computeMatchReasons(a).length || b.points - a.points);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
            Peer Connect
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Discover designers, engineers, mentors, and founders matched by shared interests and
            skills.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by skill, role, or name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827]"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((member) => {
          const matchReasons = computeMatchReasons(member);
          return (
            <article
              key={member.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMember(member.id)}
                    className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <Avatar name={member.name} src={member.avatarUrl} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#0B1324] dark:text-white truncate">
                        {member.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {member.profession || `@${member.username}`}
                        {member.location ? ` · ${member.location}` : ''}
                      </p>
                    </div>
                  </button>
                  <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                    {member.points} pts
                  </span>
                </div>

                {matchReasons.length > 0 && (
                  <div className="text-xs text-[#059669] font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{matchReasons.join(' · ')}</span>
                  </div>
                )}

                <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {member.bio || 'Careerfold community member open to connecting and collaborating.'}
                </p>

                {member.skills.length > 0 && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Skills: {member.skills.slice(0, 4).join(' · ')}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMember(member.id)}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  View Profile
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (currentUser ? onStartMessage(member.id) : onRequireAuth())}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFollow(member.id)}
                    className={`inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      member.isFollowing
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    {member.isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" /> Follow
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
