import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ExternalLink,
  Flag,
  Heart,
  Maximize2,
  MessageSquare,
  Pin,
  Reply,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { CommentItem, PollOption, PostItem, UserProfile } from '../types';
import { apiFetch, formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';

interface PostCardProps {
  post: PostItem;
  currentUser: UserProfile | null;
  canModerate?: boolean;
  onOpenCommunity: (communityId: number) => void;
  onOpenMember: (userId: number) => void;
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
}

const POST_TYPE_LABELS: Record<PostItem['postType'], string> = {
  text: 'Discussion',
  image: 'Showcase',
  link: 'Shared Link',
  question: 'Question',
  poll: 'Community Poll',
  announcement: 'Announcement',
};

export function PostCard({
  post,
  currentUser,
  canModerate = false,
  onOpenCommunity,
  onOpenMember,
  onRequireAuth,
  onRefresh,
}: PostCardProps) {
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [bookmarked, setBookmarked] = useState(post.bookmarked);
  const [pollOptions, setPollOptions] = useState<PollOption[] | null>(post.pollOptions);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(post.votedOptionId);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [submittingComment, setSubmittingComment] = useState(false);

  const [copied, setCopied] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDone, setReportDone] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen]);

  const isAuthor = currentUser?.id === post.authorId;
  const isAdminOrMod = canModerate || currentUser?.role === 'admin';

  const handleToggleLike = async () => {
    if (!currentUser) return onRequireAuth();
    const prevLiked = liked;
    setLiked(!prevLiked);
    setLikeCount((c) => Math.max(0, c + (prevLiked ? -1 : 1)));
    try {
      await apiFetch(`/api/posts/${post.id}/like`, { method: 'POST' });
    } catch {
      setLiked(prevLiked);
      setLikeCount((c) => Math.max(0, c + (prevLiked ? 1 : -1)));
    }
  };

  const handleToggleBookmark = async () => {
    if (!currentUser) return onRequireAuth();
    const prev = bookmarked;
    setBookmarked(!prev);
    try {
      await apiFetch(`/api/posts/${post.id}/bookmark`, { method: 'POST' });
    } catch {
      setBookmarked(prev);
    }
  };

  const handleVote = async (optionId: string) => {
    if (!currentUser) return onRequireAuth();
    try {
      const data = await apiFetch<{ pollOptions: PollOption[]; votedOptionId: string }>(
        `/api/posts/${post.id}/vote`,
        {
          method: 'POST',
          body: JSON.stringify({ optionId }),
        }
      );
      setPollOptions(data.pollOptions);
      setVotedOptionId(data.votedOptionId);
    } catch {
      // handled silently
    }
  };

  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const data = await apiFetch<{ comments: CommentItem[] }>(`/api/posts/${post.id}/comments`);
      setComments(Array.isArray(data?.comments) ? data.comments : []);
    } catch {
      // handled gracefully
    } finally {
      setLoadingComments(false);
    }
  };

  const handleToggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments.length === 0) {
      await loadComments();
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onRequireAuth();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      await apiFetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          content: commentText.trim(),
          parentId: replyTo?.id ?? null,
        }),
      });
      setCommentText('');
      setReplyTo(null);
      setCommentCount((c) => c + 1);
      await loadComments();
    } finally {
      setSubmittingComment(false);
    }
  };

  const handlePinToggle = async () => {
    await apiFetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPinned: !post.isPinned }),
    });
    await onRefresh();
  };

  const handleDeletePost = async () => {
    await apiFetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const handleShare = () => {
    const shareText = `${post.title} — Careerfold (${post.community.name})`;
    navigator.clipboard?.writeText(`${window.location.origin}/?post=${post.id} — ${shareText}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onRequireAuth();
    if (!reportReason.trim()) return;
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'post',
        targetId: post.id,
        reason: reportReason.trim(),
      }),
    });
    setReporting(false);
    setReportReason('');
    setReportDone(true);
  };

  const totalVotes = pollOptions ? pollOptions.reduce((sum, o) => sum + o.votes, 0) : 0;
  const topLevelComments = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<number, CommentItem[]>();
  comments
    .filter((c) => c.parentId)
    .forEach((reply) => {
      const list = repliesByParent.get(reply.parentId!) || [];
      list.push(reply);
      repliesByParent.set(reply.parentId!, list);
    });

  return (
    <article className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
      {/* Header metadata — zero pill sandwiches */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenMember(post.author.id)}
            className="shrink-0 cursor-pointer"
          >
            <Avatar name={post.author.name} src={post.author.avatarUrl} size="md" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <button
                type="button"
                onClick={() => onOpenMember(post.author.id)}
                className="font-semibold text-[#0B1324] dark:text-white hover:underline truncate cursor-pointer"
              >
                {post.author.name}
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                @{post.author.username}
              </span>
              {post.author.profession && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {post.author.profession}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <button
                type="button"
                onClick={() => onOpenCommunity(post.community.id)}
                className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                {post.community.name}
              </button>
              <span aria-hidden="true">·</span>
              <span>{POST_TYPE_LABELS[post.postType]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatRelativeTime(post.createdAt)}</span>
              {post.isPinned && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
                    <Pin className="w-3 h-3" /> Pinned
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isAdminOrMod && (
            <button
              type="button"
              onClick={handlePinToggle}
              title={post.isPinned ? 'Unpin post' : 'Pin post'}
              className="p-2 rounded-lg text-slate-400 hover:text-[#1D4ED8] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Pin className="w-4 h-4" />
            </button>
          )}
          {(isAuthor || isAdminOrMod) && (
            <button
              type="button"
              onClick={handleDeletePost}
              title="Delete post"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-2.5">
        <h3 className="font-display text-lg font-bold text-[#0B1324] dark:text-white leading-snug">
          {post.title}
        </h3>
        <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {post.content}
        </p>
      </div>

      {/* Media Image — opens full-screen Lightbox */}
      {post.mediaUrl && !mediaError && (
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Expand showcase image: ${post.title}`}
          className="group relative block w-full text-left rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 cursor-zoom-in"
        >
          <img
            src={post.mediaUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            onError={() => setMediaError(true)}
            className="w-full max-h-96 object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B1324]/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#0B1324]/80 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
            <Maximize2 className="w-3 h-3" /> View full size
          </span>
        </button>
      )}

      {/* External Link */}
      {post.linkUrl && (
        <a
          href={post.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 hover:border-[#1D4ED8]/50 transition-colors"
        >
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate">
            {post.linkUrl}
          </span>
          <ExternalLink className="w-4 h-4 text-[#1D4ED8] shrink-0" />
        </a>
      )}

      {/* Interactive Poll */}
      {post.postType === 'poll' && pollOptions && (
        <div className="space-y-2 pt-1">
          {pollOptions.map((opt) => {
            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
            const selected = votedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleVote(opt.id)}
                className={`relative w-full text-left rounded-lg border overflow-hidden px-4 py-2.5 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 dark:bg-[#1D4ED8]/15'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#1D4ED8]/10 dark:bg-[#1D4ED8]/25 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
                <div className="relative flex items-center justify-between gap-4 text-sm">
                  <span className="font-medium text-[#0B1324] dark:text-white flex items-center gap-2">
                    {selected && <Check className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                    {opt.text}
                  </span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    {pct}% ({opt.votes})
                  </span>
                </div>
              </button>
            );
          })}
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totalVotes} total votes
          </p>
        </div>
      )}

      {/* Footer Actions */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              liked
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleComments}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{commentCount}</span>
            <span>Comments</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleToggleBookmark}
            title={bookmarked ? 'Remove bookmark' : 'Save post'}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              bookmarked
                ? 'text-[#1D4ED8] bg-[#1D4ED8]/10'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => (currentUser ? setReporting((r) => !r) : onRequireAuth())}
            title="Report post"
            className="p-2 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {reporting && (
        <form onSubmit={handleReportSubmit} className="pt-2 flex gap-2">
          <input
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting this post..."
            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 rounded-lg cursor-pointer"
          >
            Submit Report
          </button>
        </form>
      )}
      {reportDone && (
        <p className="text-xs text-[#059669]">Report submitted for moderator review.</p>
      )}

      {/* Threaded Comments Drawer */}
      {showComments && (
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
          {loadingComments ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1].map((idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-2 py-0.5">
                    <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {topLevelComments.length === 0 && (
                <p className="text-xs text-slate-500">No comments yet. Start the conversation below.</p>
              )}
              {topLevelComments.map((c) => {
                const replies = repliesByParent.get(c.id) || [];
                return (
                  <div key={c.id} className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <Avatar name={c.author.name} src={c.author.avatarUrl} size="xs" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-[#0B1324] dark:text-white">
                            {c.author.name}
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {formatRelativeTime(c.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                          {c.content}
                        </p>
                        <button
                          type="button"
                          onClick={() => setReplyTo(c)}
                          className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#1D4ED8] cursor-pointer"
                        >
                          <Reply className="w-3 h-3" /> Reply
                        </button>
                      </div>
                    </div>

                    {replies.length > 0 && (
                      <div className="ml-8 pl-4 border-l border-slate-200 dark:border-slate-800 space-y-2.5">
                        {replies.map((r) => (
                          <div key={r.id} className="flex items-start gap-2.5">
                            <Avatar name={r.author.name} src={r.author.avatarUrl} size="xs" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-[#0B1324] dark:text-white">
                                  {r.author.name}
                                </span>
                                <span className="text-slate-400 tabular-nums">
                                  {formatRelativeTime(r.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                                {r.content}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={handleSubmitComment} className="space-y-2 pt-2">
            {replyTo && (
              <div className="flex items-center justify-between text-xs text-[#1D4ED8]">
                <span>Replying to {replyTo.author.name}</span>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel reply
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  currentUser ? 'Add a thoughtful comment...' : 'Sign in to join this discussion...'
                }
                className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
              />
              <button
                type="submit"
                disabled={submittingComment}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {submittingComment ? 'Posting...' : 'Reply'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Showcase Lightbox Modal */}
      {lightboxOpen && post.mediaUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={post.title}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#090E1A]/92 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 text-white"
          >
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base truncate">
                {post.title}
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                {post.author.name} · {post.community.name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close lightbox"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={() => setLightboxOpen(false)}
            className="flex-1 flex items-center justify-center my-4 min-h-0"
          >
            <img
              src={post.mediaUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[78vh] max-w-full rounded-xl object-contain shadow-2xl border border-white/10"
            />
          </div>

          <div className="text-center text-xs text-slate-400">
            Click outside or press Esc to close
          </div>
        </div>
      )}
    </article>
  );
}
