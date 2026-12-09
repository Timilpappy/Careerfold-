import { useEffect, useState } from 'react';
import { MessageSquarePlus, Reply, Search, Send, Users } from 'lucide-react';
import {
  ChatMessageItem,
  ConversationItem,
  MemberDirectoryItem,
  UserProfile,
} from '../types';
import { apiFetch, formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';
import { EmptyStateIllustration } from './EmptyStateIllustration';

interface MessagesViewProps {
  currentUser: UserProfile | null;
  members: MemberDirectoryItem[];
  initialConversationId: number | null;
  onRequireAuth: () => void;
}

export function MessagesView({
  currentUser,
  members,
  initialConversationId,
  onRequireAuth,
}: MessagesViewProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<number | null>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessageItem | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<number[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const loadConversations = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ conversations: ConversationItem[] }>('/api/conversations');
      const nextConvs = Array.isArray(data?.conversations) ? data.conversations : [];
      setConversations(nextConvs);
      if (!selectedConvId && nextConvs[0]) {
        setSelectedConvId(nextConvs[0].id);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (convId: number) => {
    try {
      const data = await apiFetch<{ messages: ChatMessageItem[] }>(
        `/api/conversations/${convId}/messages`
      );
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [currentUser?.id]);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
    }
  }, [initialConversationId]);

  useEffect(() => {
    if (currentUser && selectedConvId) {
      loadMessages(selectedConvId);
    }
  }, [currentUser?.id, selectedConvId]);

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0B1324] dark:text-white">
          Private Messaging
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Sign in with Google to start private 1-to-1 chats and group conversations with members in
          your circles.
        </p>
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    await apiFetch(`/api/conversations/${selectedConvId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: text, replyToId: replyTo?.id ?? null }),
    });
    setReplyTo(null);
    await loadMessages(selectedConvId);
    await loadConversations();
  };

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecipients.length === 0) return;
    const data = await apiFetch<{ conversationId: number }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({
        participantIds: selectedRecipients,
        type: selectedRecipients.length > 1 ? 'group' : 'direct',
        title: groupTitle.trim() || undefined,
      }),
    });
    setShowNewChat(false);
    setSelectedRecipients([]);
    setGroupTitle('');
    await loadConversations();
    setSelectedConvId(data.conversationId);
  };

  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const safeMessages = Array.isArray(messages) ? messages : [];
  const safeMembers = Array.isArray(members) ? members : [];

  const activeConv = safeConversations.find((c) => c.id === selectedConvId) || null;
  const getConversationTitle = (conv: ConversationItem | null) => {
    if (!conv) return 'Conversation';
    const participants = Array.isArray(conv.participants) ? conv.participants : [];
    if (conv.type === 'group') {
      return conv.title || participants.map((p) => p.name.split(' ')[0]).join(', ');
    }
    const other = participants.find((p) => p.id !== currentUser.id) || participants[0];
    return other ? other.name : 'Conversation';
  };

  const filteredConversations = safeConversations.filter((c) =>
    getConversationTitle(c).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMessages = safeMessages.filter((m) =>
    !searchQuery.trim()
      ? true
      : m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getConversationTitle(activeConv).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const otherMembers = safeMembers.filter((m) => m.id !== currentUser.id);

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid md:grid-cols-12 min-h-[560px]">
      {/* Conversation List */}
      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
              Messages
            </h2>
            <button
              type="button"
              onClick={() => setShowNewChat((s) => !s)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#1D4ED8]/10 rounded-lg hover:bg-[#1D4ED8]/15 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" /> New Chat
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search chats or messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900"
            />
          </div>
        </div>

        {showNewChat && (
          <form
            onSubmit={handleCreateConversation}
            className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 space-y-3"
          >
            <p className="text-xs font-semibold text-[#0B1324] dark:text-white">
              Select members (1 for DM, 2+ for Group)
            </p>
            {selectedRecipients.length > 1 && (
              <input
                type="text"
                placeholder="Group chat title (optional)"
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            )}
            <div className="max-h-40 overflow-y-auto space-y-1">
              {otherMembers.map((m) => {
                const checked = selectedRecipients.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="flex items-center gap-2 text-xs py-1 px-2 rounded hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedRecipients(
                          checked
                            ? selectedRecipients.filter((id) => id !== m.id)
                            : [...selectedRecipients, m.id]
                        )
                      }
                    />
                    <span className="font-medium truncate">{m.name}</span>
                    <span className="text-slate-400 truncate">@{m.username}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewChat(false)}
                className="text-xs text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selectedRecipients.length === 0}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg disabled:opacity-50 cursor-pointer"
              >
                Start Chat
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {loading && conversations.length === 0 && (
            <div className="p-3.5 space-y-3 animate-pulse">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-3 py-1">
                  <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loading && filteredConversations.length === 0 && (
            <div className="p-6 text-center space-y-2.5">
              <EmptyStateIllustration variant="messages" />
              <div className="text-xs font-semibold text-[#0B1324] dark:text-white">
                No conversations yet
              </div>
              <p className="text-xs text-slate-500">
                Click New Chat above or message someone from Peer Connect.
              </p>
            </div>
          )}
          {filteredConversations.map((conv) => {
            const title = getConversationTitle(conv);
            const other =
              conv.participants.find((p) => p.id !== currentUser.id) || conv.participants[0];
            const active = conv.id === selectedConvId;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelectedConvId(conv.id)}
                className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8]/8 dark:bg-[#1D4ED8]/20'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                {conv.type === 'group' ? (
                  <div className="w-10 h-10 rounded-full bg-[#1D4ED8]/12 text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                ) : (
                  <Avatar name={title} src={other?.avatarUrl} size="md" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#0B1324] dark:text-white truncate">
                      {title}
                    </span>
                    {conv.lastMessage && (
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatRelativeTime(conv.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {conv.lastMessage ? conv.lastMessage.content : 'Start the conversation'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Chat Thread */}
      <div className="md:col-span-8 flex flex-col">
        {activeConv ? (
          <>
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white">
                  {getConversationTitle(activeConv)}
                </h3>
                <p className="text-xs text-slate-500">
                  {activeConv.type === 'group'
                    ? `${activeConv.participants.length} participants`
                    : activeConv.participants.find((p) => p.id !== currentUser.id)?.profession ||
                      'Private 1-to-1 conversation'}
                </p>
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[400px]">
              {filteredMessages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-10">
                  No messages yet. Say hello to start collaborating.
                </p>
              ) : (
                filteredMessages.map((msg) => {
                  const mine = msg.senderId === currentUser.id;
                  const parentMsg = msg.replyToId
                    ? messages.find((m) => m.id === msg.replyToId)
                    : null;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm space-y-1 ${
                          mine
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-[#0B1324] dark:text-slate-100'
                        }`}
                      >
                        {parentMsg && (
                          <div
                            className={`text-[11px] pb-1 mb-1 border-b ${
                              mine
                                ? 'border-white/25 text-white/80'
                                : 'border-slate-200 dark:border-slate-700 text-slate-500'
                            }`}
                          >
                            Replying to {parentMsg.sender.name}: {parentMsg.content.slice(0, 60)}
                          </div>
                        )}
                        {!mine && activeConv.type === 'group' && (
                          <div className="text-[11px] font-semibold opacity-75">
                            {msg.sender.name}
                          </div>
                        )}
                        <p className="leading-relaxed">{msg.content}</p>
                        <div
                          className={`flex items-center justify-between gap-3 text-[10px] ${
                            mine ? 'text-white/75' : 'text-slate-400'
                          }`}
                        >
                          <span className="tabular-nums">{formatRelativeTime(msg.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <Reply className="w-2.5 h-2.5" /> Reply
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2"
            >
              {replyTo && (
                <div className="flex items-center justify-between text-xs text-[#1D4ED8]">
                  <span className="truncate">
                    Replying to {replyTo.sender.name}: {replyTo.content}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-slate-500 shrink-0 ml-2 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <EmptyStateIllustration variant="messages" />
            <div className="font-display font-semibold text-sm text-[#0B1324] dark:text-white">
              Your Careerfold Inbox
            </div>
            <p className="text-xs text-slate-500 max-w-xs">
              Select a conversation on the left or start a direct or group chat with fellow
              circle members.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
