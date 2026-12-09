import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface CommunityRule {
  title: string;
  description: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface NotificationPreferences {
  likes: boolean;
  comments: boolean;
  follows: boolean;
  messages: boolean;
  events: boolean;
  announcements: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'members';
  allowDirectMessages: 'everyone' | 'connections';
  showOnlineStatus: boolean;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  username: text('username').notNull().unique(),
  avatarUrl: text('avatar_url'),
  coverUrl: text('cover_url'),
  bio: text('bio').default(''),
  location: text('location').default(''),
  profession: text('profession').default(''),
  website: text('website').default(''),
  interests: jsonb('interests').$type<string[]>().default([]).notNull(),
  skills: jsonb('skills').$type<string[]>().default([]).notNull(),
  role: text('role').$type<'member' | 'admin'>().default('member').notNull(),
  onboarded: boolean('onboarded').default(false).notNull(),
  points: integer('points').default(10).notNull(),
  notificationPrefs: jsonb('notification_prefs')
    .$type<NotificationPreferences>()
    .default({
      likes: true,
      comments: true,
      follows: true,
      messages: true,
      events: true,
      announcements: true,
    })
    .notNull(),
  privacySettings: jsonb('privacy_settings')
    .$type<PrivacySettings>()
    .default({
      profileVisibility: 'public',
      allowDirectMessages: 'everyone',
      showOnlineStatus: true,
    })
    .notNull(),
  isSuspended: boolean('is_suspended').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communities = pgTable('communities', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  privacy: text('privacy').$type<'public' | 'private' | 'hidden'>().default('public').notNull(),
  coverUrl: text('cover_url'),
  accentColor: text('accent_color').default('#1D4ED8').notNull(),
  rules: jsonb('rules').$type<CommunityRule[]>().default([]).notNull(),
  ownerId: integer('owner_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  memberCount: integer('member_count').default(1).notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityMembers = pgTable(
  'community_members',
  {
    id: serial('id').primaryKey(),
    communityId: integer('community_id')
      .references(() => communities.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').$type<'owner' | 'moderator' | 'member'>().default('member').notNull(),
    status: text('status').$type<'approved' | 'pending' | 'suspended'>().default('approved').notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('community_member_unique_idx').on(table.communityId, table.userId)]
);

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  communityId: integer('community_id')
    .references(() => communities.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  postType: text('post_type')
    .$type<'text' | 'image' | 'link' | 'question' | 'poll' | 'announcement'>()
    .default('text')
    .notNull(),
  mediaUrl: text('media_url'),
  linkUrl: text('link_url'),
  pollOptions: jsonb('poll_options').$type<PollOption[]>(),
  pollEndsAt: timestamp('poll_ends_at'),
  isPinned: boolean('is_pinned').default(false).notNull(),
  likeCount: integer('like_count').default(0).notNull(),
  commentCount: integer('comment_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postLikes = pgTable(
  'post_likes',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    reactionType: text('reaction_type').default('like').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('post_like_unique_idx').on(table.postId, table.userId)]
);

export const pollVotes = pgTable(
  'poll_votes',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    optionId: text('option_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('poll_vote_unique_idx').on(table.postId, table.userId)]
);

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  parentId: integer('parent_id'),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bookmarks = pgTable(
  'bookmarks',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('bookmark_unique_idx').on(table.userId, table.postId)]
);

export const follows = pgTable(
  'follows',
  {
    id: serial('id').primaryKey(),
    followerId: integer('follower_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: integer('following_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('follow_unique_idx').on(table.followerId, table.followingId)]
);

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  communityId: integer('community_id')
    .references(() => communities.id, { onDelete: 'cascade' })
    .notNull(),
  creatorId: integer('creator_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  eventType: text('event_type').default('Workshop').notNull(),
  attendanceMode: text('attendance_mode').$type<'online' | 'physical'>().default('online').notNull(),
  venueOrLink: text('venue_or_link').notNull(),
  bannerUrl: text('banner_url'),
  eventDate: timestamp('event_date').notNull(),
  attendeeLimit: integer('attendee_limit').default(100).notNull(),
  goingCount: integer('going_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eventAttendees = pgTable(
  'event_attendees',
  {
    id: serial('id').primaryKey(),
    eventId: integer('event_id')
      .references(() => events.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').$type<'going' | 'interested'>().default('going').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('event_attendee_unique_idx').on(table.eventId, table.userId)]
);

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  type: text('type').$type<'direct' | 'group'>().default('direct').notNull(),
  title: text('title'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const conversationMembers = pgTable(
  'conversation_members',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    lastReadAt: timestamp('last_read_at').defaultNow(),
  },
  (table) => [uniqueIndex('conv_member_unique_idx').on(table.conversationId, table.userId)]
);

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .references(() => conversations.id, { onDelete: 'cascade' })
    .notNull(),
  senderId: integer('sender_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  replyToId: integer('reply_to_id'),
  reaction: text('reaction'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const resources = pgTable('resources', {
  id: serial('id').primaryKey(),
  communityId: integer('community_id')
    .references(() => communities.id, { onDelete: 'cascade' })
    .notNull(),
  uploaderId: integer('uploader_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  resourceType: text('resource_type')
    .$type<'template' | 'guide' | 'pdf' | 'video' | 'link'>()
    .default('link')
    .notNull(),
  url: text('url').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  communityId: integer('community_id').references(() => communities.id, { onDelete: 'set null' }),
  posterId: integer('poster_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  companyOrCircle: text('company_or_circle').notNull(),
  opportunityType: text('opportunity_type')
    .$type<'freelance' | 'job' | 'internship' | 'collaboration' | 'mentorship'>()
    .default('collaboration')
    .notNull(),
  location: text('location').default('Remote').notNull(),
  compensation: text('compensation').default('Competitive').notNull(),
  description: text('description').notNull(),
  applyUrl: text('apply_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
  type: text('type').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetType: text('target_type').$type<'post' | 'comment' | 'user' | 'message'>().notNull(),
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  status: text('status').$type<'pending' | 'resolved' | 'dismissed'>().default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userBadges = pgTable(
  'user_badges',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    badgeKey: text('badge_key').notNull(),
    badgeName: text('badge_name').notNull(),
    description: text('description').notNull(),
    awardedAt: timestamp('awarded_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_badge_unique_idx').on(table.userId, table.badgeKey)]
);

export interface ArrangedCvData {
  fullName: string;
  headline: string;
  contactLine: string;
  professionalSummary: string;
  sectionOrder: string[];
  coreSkills: { category: string; items: string[] }[];
  experience: {
    role: string;
    organization: string;
    period: string;
    location: string;
    highlights: string[];
  }[];
  education: {
    credential: string;
    institution: string;
    period: string;
    details: string;
  }[];
  projectsOrCertifications: {
    title: string;
    context: string;
    impact: string;
  }[];
  improvementNotes: string[];
  visualTemplate?: 'classic' | 'modern' | 'compact';
}

export const cvDocuments = pgTable('cv_documents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  targetRole: text('target_role').default('').notNull(),
  arrangementStyle: text('arrangement_style').default('reverse-chronological').notNull(),
  rawNotes: text('raw_notes').default('').notNull(),
  arrangedData: jsonb('arranged_data').$type<ArrangedCvData>(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  ownedCommunities: many(communities),
  memberships: many(communityMembers),
  posts: many(posts),
  comments: many(comments),
  badges: many(userBadges),
}));

export const communitiesRelations = relations(communities, ({ one, many }) => ({
  owner: one(users, {
    fields: [communities.ownerId],
    references: [users.id],
  }),
  members: many(communityMembers),
  posts: many(posts),
  events: many(events),
  resources: many(resources),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  community: one(communities, {
    fields: [posts.communityId],
    references: [communities.id],
  }),
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  comments: many(comments),
  likes: many(postLikes),
}));
