import { Router } from 'express';
import { and, count, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bookmarks,
  comments,
  communities,
  communityMembers,
  conversationMembers,
  conversations,
  cvDocuments,
  eventAttendees,
  events,
  follows,
  messages,
  notifications,
  opportunities,
  pollVotes,
  postLikes,
  posts,
  reports,
  resources,
  userBadges,
  users,
} from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import { awardBadge } from '../db/users.ts';
import { arrangeCvWithGemini } from '../lib/gemini.ts';
import { AuthRequest, optionalAuth, requireAuth } from '../middleware/auth.ts';

function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);
  return `${base || 'circle'}-${Math.random().toString(36).slice(2, 6)}`;
}

async function getMemberRole(communityId: number, userId: number) {
  const rows = await db
    .select()
    .from(communityMembers)
    .where(and(eq(communityMembers.communityId, communityId), eq(communityMembers.userId, userId)))
    .limit(1);
  return rows[0] || null;
}

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

apiRouter.get('/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();

    const currentUserId = req.dbUser?.id ?? null;

    const allCommunities = await db
      .select()
      .from(communities)
      .orderBy(desc(communities.isFeatured), desc(communities.memberCount));

    let myMemberships: (typeof communityMembers.$inferSelect)[] = [];
    if (currentUserId) {
      myMemberships = await db
        .select()
        .from(communityMembers)
        .where(eq(communityMembers.userId, currentUserId));
    }

    const membershipMap = new Map(myMemberships.map((m) => [m.communityId, m]));

    const visibleCommunities = allCommunities.filter(
      (c) =>
        c.privacy !== 'hidden' ||
        membershipMap.get(c.id)?.status === 'approved' ||
        req.dbUser?.role === 'admin'
    );

    const accessibleCommunityIds = visibleCommunities
      .filter((c) => c.privacy === 'public' || membershipMap.get(c.id)?.status === 'approved' || req.dbUser?.role === 'admin')
      .map((c) => c.id);

    const rawPosts =
      accessibleCommunityIds.length > 0
        ? await db
            .select({
              post: posts,
              author: {
                id: users.id,
                name: users.name,
                username: users.username,
                avatarUrl: users.avatarUrl,
                profession: users.profession,
                points: users.points,
              },
              community: {
                id: communities.id,
                name: communities.name,
                slug: communities.slug,
                category: communities.category,
                accentColor: communities.accentColor,
              },
            })
            .from(posts)
            .innerJoin(users, eq(posts.authorId, users.id))
            .innerJoin(communities, eq(posts.communityId, communities.id))
            .where(inArray(posts.communityId, accessibleCommunityIds))
            .orderBy(desc(posts.isPinned), desc(posts.createdAt))
            .limit(40)
        : [];

    const upcomingEvents = await db
      .select({
        event: events,
        community: {
          id: communities.id,
          name: communities.name,
          category: communities.category,
        },
      })
      .from(events)
      .innerJoin(communities, eq(events.communityId, communities.id))
      .orderBy(events.eventDate)
      .limit(20);

    const opportunityRows = await db
      .select({
        opportunity: opportunities,
        poster: {
          id: users.id,
          name: users.name,
          username: users.username,
          profession: users.profession,
          avatarUrl: users.avatarUrl,
        },
        community: {
          id: communities.id,
          name: communities.name,
        },
      })
      .from(opportunities)
      .innerJoin(users, eq(opportunities.posterId, users.id))
      .leftJoin(communities, eq(opportunities.communityId, communities.id))
      .orderBy(desc(opportunities.createdAt))
      .limit(25);

    const resourceRows = await db
      .select({
        resource: resources,
        uploader: {
          id: users.id,
          name: users.name,
          username: users.username,
        },
        community: {
          id: communities.id,
          name: communities.name,
        },
      })
      .from(resources)
      .innerJoin(users, eq(resources.uploaderId, users.id))
      .innerJoin(communities, eq(resources.communityId, communities.id))
      .orderBy(desc(resources.createdAt))
      .limit(25);

    const memberRows = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        avatarUrl: users.avatarUrl,
        coverUrl: users.coverUrl,
        bio: users.bio,
        location: users.location,
        profession: users.profession,
        website: users.website,
        interests: users.interests,
        skills: users.skills,
        points: users.points,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.isSuspended, false))
      .orderBy(desc(users.points))
      .limit(40);

    const allBadges = await db.select().from(userBadges).limit(150);

    let currentUser = null;
    let likedPostIds: number[] = [];
    let bookmarkedPostIds: number[] = [];
    let followingIds: number[] = [];
    let eventStatuses: Record<number, 'going' | 'interested'> = {};
    let myVotes: Record<number, string> = {};
    let unreadNotifications = 0;

    if (currentUserId) {
      const uRows = await db.select().from(users).where(eq(users.id, currentUserId)).limit(1);
      currentUser = uRows[0] || null;

      const [likesRows, bmRows, followRows, rsvpRows, voteRows, notifCount] = await Promise.all([
        db.select().from(postLikes).where(eq(postLikes.userId, currentUserId)),
        db.select().from(bookmarks).where(eq(bookmarks.userId, currentUserId)),
        db.select().from(follows).where(eq(follows.followerId, currentUserId)),
        db.select().from(eventAttendees).where(eq(eventAttendees.userId, currentUserId)),
        db.select().from(pollVotes).where(eq(pollVotes.userId, currentUserId)),
        db
          .select({ value: count() })
          .from(notifications)
          .where(and(eq(notifications.userId, currentUserId), eq(notifications.isRead, false))),
      ]);

      likedPostIds = likesRows.map((r) => r.postId);
      bookmarkedPostIds = bmRows.map((r) => r.postId);
      followingIds = followRows.map((r) => r.followingId);
      rsvpRows.forEach((r) => {
        eventStatuses[r.eventId] = r.status;
      });
      voteRows.forEach((v) => {
        myVotes[v.postId] = v.optionId;
      });
      unreadNotifications = Number(notifCount[0]?.value || 0);
    }

    res.json({
      currentUser,
      communities: visibleCommunities.map((c) => ({
        ...c,
        membership: membershipMap.get(c.id) || null,
      })),
      posts: rawPosts.map((row) => ({
        ...row.post,
        author: row.author,
        community: row.community,
        liked: likedPostIds.includes(row.post.id),
        bookmarked: bookmarkedPostIds.includes(row.post.id),
        votedOptionId: myVotes[row.post.id] || null,
      })),
      events: upcomingEvents.map((row) => ({
        ...row.event,
        community: row.community,
        myStatus: eventStatuses[row.event.id] || null,
      })),
      opportunities: opportunityRows.map((row) => ({
        ...row.opportunity,
        poster: row.poster,
        community: row.community,
      })),
      resources: resourceRows.map((row) => ({
        ...row.resource,
        uploader: row.uploader,
        community: row.community,
      })),
      members: memberRows.map((m) => ({
        ...m,
        badges: allBadges.filter((b) => b.userId === m.id),
        isFollowing: followingIds.includes(m.id),
      })),
      unreadNotifications,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load Careerfold workspace data.' });
  }
});

apiRouter.patch('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const {
      name,
      username,
      bio,
      location,
      profession,
      website,
      avatarUrl,
      coverUrl,
      interests,
      skills,
      onboarded,
      notificationPrefs,
      privacySettings,
      joinCommunityIds,
    } = req.body || {};

    const isBannerTheme = typeof coverUrl === 'string' && /^theme:[a-z0-9-]+$/.test(coverUrl.trim());
    if (!isSafeUrl(website) || !isSafeUrl(avatarUrl) || (coverUrl && !isBannerTheme && !isSafeUrl(coverUrl))) {
      return res.status(400).json({ error: 'Invalid URL scheme provided.' });
    }

    const updateData: Partial<typeof users.$inferInsert> = {};
    if (typeof name === 'string' && name.trim()) updateData.name = name.trim().slice(0, 60);
    if (typeof username === 'string' && username.trim()) {
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
      if (cleanUsername.length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, underscores).' });
      }
      updateData.username = cleanUsername;
    }
    if (typeof bio === 'string') updateData.bio = bio.trim().slice(0, 400);
    if (typeof location === 'string') updateData.location = location.trim().slice(0, 80);
    if (typeof profession === 'string') updateData.profession = profession.trim().slice(0, 80);
    if (typeof website === 'string') updateData.website = website.trim().slice(0, 180);
    if (typeof avatarUrl === 'string') updateData.avatarUrl = avatarUrl.trim().slice(0, 300) || null;
    if (typeof coverUrl === 'string') updateData.coverUrl = coverUrl.trim().slice(0, 300) || null;
    if (Array.isArray(interests)) {
      updateData.interests = interests.filter((x) => typeof x === 'string').slice(0, 12);
    }
    if (Array.isArray(skills)) {
      updateData.skills = skills.filter((x) => typeof x === 'string').slice(0, 15);
    }
    if (typeof onboarded === 'boolean') updateData.onboarded = onboarded;
    if (notificationPrefs && typeof notificationPrefs === 'object') {
      updateData.notificationPrefs = notificationPrefs;
    }
    if (privacySettings && typeof privacySettings === 'object') {
      updateData.privacySettings = privacySettings;
    }

    const updated = await db.update(users).set(updateData).where(eq(users.id, userId)).returning();

    if (Array.isArray(joinCommunityIds) && joinCommunityIds.length > 0) {
      const numericIds = joinCommunityIds.filter((id) => Number.isInteger(id)).slice(0, 10);
      if (numericIds.length > 0) {
        const publicCircles = await db
          .select()
          .from(communities)
          .where(and(inArray(communities.id, numericIds), eq(communities.privacy, 'public')));

        for (const circle of publicCircles) {
          const inserted = await db
            .insert(communityMembers)
            .values({
              communityId: circle.id,
              userId,
              role: 'member',
              status: 'approved',
            })
            .onConflictDoNothing()
            .returning();

          if (inserted.length > 0) {
            await db
              .update(communities)
              .set({ memberCount: sql`${communities.memberCount} + 1` })
              .where(eq(communities.id, circle.id));
          }
        }
      }
    }

    res.json({ user: updated[0] });
  } catch (error: any) {
    if (error?.code === '23505') {
      return res.status(409).json({ error: 'That username is already taken.' });
    }
    console.error('Update /me failed:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

apiRouter.post('/communities', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { name, description, category, tags, privacy, coverUrl, accentColor, rules } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 3) {
      return res.status(400).json({ error: 'Community name must be at least 3 characters.' });
    }
    if (!description || typeof description !== 'string' || description.trim().length < 10) {
      return res.status(400).json({ error: 'Please add a clear description (at least 10 characters).' });
    }
    if (!isSafeUrl(coverUrl)) {
      return res.status(400).json({ error: 'Invalid cover image URL.' });
    }

    const safePrivacy = privacy === 'private' || privacy === 'hidden' ? privacy : 'public';
    const created = await db
      .insert(communities)
      .values({
        slug: slugify(name),
        name: name.trim().slice(0, 80),
        description: description.trim().slice(0, 600),
        category: typeof category === 'string' && category.trim() ? category.trim() : 'Technology',
        tags: Array.isArray(tags) ? tags.filter((t) => typeof t === 'string').slice(0, 8) : [],
        privacy: safePrivacy,
        coverUrl: typeof coverUrl === 'string' && coverUrl.trim() ? coverUrl.trim() : null,
        accentColor: typeof accentColor === 'string' ? accentColor : '#1D4ED8',
        rules: Array.isArray(rules) ? rules.slice(0, 10) : [],
        ownerId: userId,
        memberCount: 1,
      })
      .returning();

    const community = created[0];
    await db.insert(communityMembers).values({
      communityId: community.id,
      userId,
      role: 'owner',
      status: 'approved',
    });

    await awardBadge(
      userId,
      'community_builder',
      'Community Builder',
      'Created and launched a new community on Careerfold.',
      40
    );

    res.status(201).json({ community: { ...community, membership: { role: 'owner', status: 'approved' } } });
  } catch (error) {
    console.error('Create community error:', error);
    res.status(500).json({ error: 'Failed to create community.' });
  }
});

apiRouter.get('/communities/:id/details', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const communityId = Number(req.params.id);
    if (!Number.isInteger(communityId)) {
      return res.status(400).json({ error: 'Invalid community ID' });
    }

    const rows = await db.select().from(communities).where(eq(communities.id, communityId)).limit(1);
    const community = rows[0];
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    const currentUserId = req.dbUser?.id ?? null;
    const myMembership = currentUserId ? await getMemberRole(communityId, currentUserId) : null;
    const isAdmin = req.dbUser?.role === 'admin';

    if (community.privacy === 'hidden' && myMembership?.status !== 'approved' && !isAdmin) {
      return res.status(403).json({ error: 'This community is hidden and requires an invitation.' });
    }

    const membersList = await db
      .select({
        membershipId: communityMembers.id,
        role: communityMembers.role,
        status: communityMembers.status,
        joinedAt: communityMembers.joinedAt,
        user: {
          id: users.id,
          name: users.name,
          username: users.username,
          avatarUrl: users.avatarUrl,
          profession: users.profession,
          points: users.points,
        },
      })
      .from(communityMembers)
      .innerJoin(users, eq(communityMembers.userId, users.id))
      .where(eq(communityMembers.communityId, communityId))
      .limit(100);

    const isModeratorOrOwner =
      myMembership?.role === 'owner' || myMembership?.role === 'moderator' || isAdmin;

    const visibleMembers = membersList.filter(
      (m) => m.status === 'approved' || isModeratorOrOwner
    );

    res.json({
      community,
      myMembership,
      members: visibleMembers,
    });
  } catch (error) {
    console.error('Fetch community details failed:', error);
    res.status(500).json({ error: 'Failed to load community details.' });
  }
});

apiRouter.patch('/communities/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const communityId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const membership = await getMemberRole(communityId, userId);

    if (membership?.role !== 'owner' && membership?.role !== 'moderator' && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Only community owners or moderators can edit community settings.' });
    }

    const { name, description, privacy, rules, category } = req.body || {};
    const updates: Partial<typeof communities.$inferInsert> = {};
    if (typeof name === 'string' && name.trim().length >= 3) updates.name = name.trim().slice(0, 80);
    if (typeof description === 'string' && description.trim()) updates.description = description.trim().slice(0, 600);
    if (privacy === 'public' || privacy === 'private' || privacy === 'hidden') updates.privacy = privacy;
    if (Array.isArray(rules)) updates.rules = rules.slice(0, 12);
    if (typeof category === 'string' && category.trim()) updates.category = category.trim();

    const updated = await db
      .update(communities)
      .set(updates)
      .where(eq(communities.id, communityId))
      .returning();

    res.json({ community: updated[0] });
  } catch (error) {
    console.error('Update community failed:', error);
    res.status(500).json({ error: 'Failed to update community.' });
  }
});

apiRouter.post('/communities/:id/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    const communityId = Number(req.params.id);
    const userId = req.dbUser!.id;

    const rows = await db.select().from(communities).where(eq(communities.id, communityId)).limit(1);
    const community = rows[0];
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }
    if (community.privacy === 'hidden') {
      return res.status(403).json({ error: 'Hidden communities are invite-only.' });
    }

    const existing = await getMemberRole(communityId, userId);
    if (existing) {
      return res.json({ membership: existing, community });
    }

    const status = community.privacy === 'public' ? 'approved' : 'pending';
    const inserted = await db
      .insert(communityMembers)
      .values({
        communityId,
        userId,
        role: 'member',
        status,
      })
      .returning();

    if (status === 'approved') {
      await db
        .update(communities)
        .set({ memberCount: sql`${communities.memberCount} + 1` })
        .where(eq(communities.id, communityId));
    } else {
      await db.insert(notifications).values({
        userId: community.ownerId,
        actorId: userId,
        type: 'community_request',
        title: `New membership request in ${community.name}`,
        body: `${req.dbUser!.name} requested to join your private community.`,
        referenceType: 'community',
        referenceId: communityId,
      });
    }

    res.json({ membership: inserted[0], status });
  } catch (error) {
    console.error('Join community failed:', error);
    res.status(500).json({ error: 'Failed to join community.' });
  }
});

apiRouter.post('/communities/:id/leave', requireAuth, async (req: AuthRequest, res) => {
  try {
    const communityId = Number(req.params.id);
    const userId = req.dbUser!.id;

    const existing = await getMemberRole(communityId, userId);
    if (!existing) {
      return res.json({ ok: true });
    }
    if (existing.role === 'owner') {
      return res.status(400).json({ error: 'Community owners cannot leave without transferring ownership.' });
    }

    await db
      .delete(communityMembers)
      .where(and(eq(communityMembers.communityId, communityId), eq(communityMembers.userId, userId)));

    if (existing.status === 'approved') {
      await db
        .update(communities)
        .set({ memberCount: sql`GREATEST(${communities.memberCount} - 1, 1)` })
        .where(eq(communities.id, communityId));
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Leave community failed:', error);
    res.status(500).json({ error: 'Failed to leave community.' });
  }
});

apiRouter.post('/communities/:id/members/:targetUserId/manage', requireAuth, async (req: AuthRequest, res) => {
  try {
    const communityId = Number(req.params.id);
    const targetUserId = Number(req.params.targetUserId);
    const { action } = req.body || {};

    const actorMembership = await getMemberRole(communityId, req.dbUser!.id);
    const isAdmin = req.dbUser!.role === 'admin';
    if (actorMembership?.role !== 'owner' && actorMembership?.role !== 'moderator' && !isAdmin) {
      return res.status(403).json({ error: 'Insufficient community permissions.' });
    }

    const targetMembership = await getMemberRole(communityId, targetUserId);
    if (!targetMembership) {
      return res.status(404).json({ error: 'Member not found in community.' });
    }
    if (targetMembership.role === 'owner' && !isAdmin) {
      return res.status(403).json({ error: 'Cannot modify community owner.' });
    }

    if (action === 'approve' && targetMembership.status === 'pending') {
      await db
        .update(communityMembers)
        .set({ status: 'approved' })
        .where(eq(communityMembers.id, targetMembership.id));
      await db
        .update(communities)
        .set({ memberCount: sql`${communities.memberCount} + 1` })
        .where(eq(communities.id, communityId));
      await db.insert(notifications).values({
        userId: targetUserId,
        actorId: req.dbUser!.id,
        type: 'community_approved',
        title: 'Membership approved',
        body: 'Your request to join the community was approved.',
        referenceType: 'community',
        referenceId: communityId,
      });
    } else if (action === 'remove' || action === 'reject') {
      await db.delete(communityMembers).where(eq(communityMembers.id, targetMembership.id));
      if (targetMembership.status === 'approved') {
        await db
          .update(communities)
          .set({ memberCount: sql`GREATEST(${communities.memberCount} - 1, 1)` })
          .where(eq(communities.id, communityId));
      }
    } else if (action === 'promote' && (actorMembership?.role === 'owner' || isAdmin)) {
      await db
        .update(communityMembers)
        .set({ role: 'moderator' })
        .where(eq(communityMembers.id, targetMembership.id));
    } else if (action === 'demote' && (actorMembership?.role === 'owner' || isAdmin)) {
      await db
        .update(communityMembers)
        .set({ role: 'member' })
        .where(eq(communityMembers.id, targetMembership.id));
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Manage member error:', error);
    res.status(500).json({ error: 'Failed to update member status.' });
  }
});

apiRouter.post('/posts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { communityId, title, content, postType, mediaUrl, linkUrl, pollOptions } = req.body || {};

    const cId = Number(communityId);
    if (!Number.isInteger(cId)) {
      return res.status(400).json({ error: 'Please choose a valid community.' });
    }
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({ error: 'Post title must be at least 3 characters.' });
    }
    if (!content || typeof content !== 'string' || content.trim().length < 5) {
      return res.status(400).json({ error: 'Post content must be at least 5 characters.' });
    }
    if (!isSafeUrl(mediaUrl) || !isSafeUrl(linkUrl)) {
      return res.status(400).json({ error: 'Invalid link or media URL.' });
    }

    const membership = await getMemberRole(cId, userId);
    if ((!membership || membership.status !== 'approved') && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Join this community first to publish posts.' });
    }

    const allowedTypes = ['text', 'image', 'link', 'question', 'poll', 'announcement'] as const;
    const safeType = allowedTypes.includes(postType) ? postType : 'text';

    if (
      safeType === 'announcement' &&
      membership?.role !== 'owner' &&
      membership?.role !== 'moderator' &&
      req.dbUser!.role !== 'admin'
    ) {
      return res.status(403).json({ error: 'Only community owners or moderators can publish announcements.' });
    }

    let formattedPoll = null;
    if (safeType === 'poll') {
      const cleanOpts = Array.isArray(pollOptions)
        ? pollOptions
            .filter((o) => typeof o === 'string' && o.trim().length > 0)
            .slice(0, 6)
            .map((text, idx) => ({ id: `opt_${Date.now()}_${idx}`, text: text.trim().slice(0, 80), votes: 0 }))
        : [];
      if (cleanOpts.length < 2) {
        return res.status(400).json({ error: 'Polls require at least 2 options.' });
      }
      formattedPoll = cleanOpts;
    }

    const inserted = await db
      .insert(posts)
      .values({
        communityId: cId,
        authorId: userId,
        title: title.trim().slice(0, 140),
        content: content.trim().slice(0, 4000),
        postType: safeType,
        mediaUrl: typeof mediaUrl === 'string' && mediaUrl.trim() ? mediaUrl.trim() : null,
        linkUrl: typeof linkUrl === 'string' && linkUrl.trim() ? linkUrl.trim() : null,
        pollOptions: formattedPoll,
        isPinned: safeType === 'announcement',
      })
      .returning();

    await awardBadge(userId, 'first_step', 'First Step', 'Published your first post in a Careerfold community.', 15);

    res.status(201).json({ post: inserted[0] });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to publish post.' });
  }
});

apiRouter.patch('/posts/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const rows = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    const post = rows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const membership = await getMemberRole(post.communityId, userId);
    const isMod = membership?.role === 'owner' || membership?.role === 'moderator' || req.dbUser!.role === 'admin';
    const isAuthor = post.authorId === userId;

    if (!isAuthor && !isMod) {
      return res.status(403).json({ error: 'Not authorized to edit this post.' });
    }

    const { title, content, isPinned } = req.body || {};
    const updates: Partial<typeof posts.$inferInsert> = {};
    if (isAuthor && typeof title === 'string' && title.trim()) updates.title = title.trim().slice(0, 140);
    if (isAuthor && typeof content === 'string' && content.trim()) updates.content = content.trim().slice(0, 4000);
    if (typeof isPinned === 'boolean' && isMod) updates.isPinned = isPinned;

    const updated = await db.update(posts).set(updates).where(eq(posts.id, postId)).returning();
    res.json({ post: updated[0] });
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ error: 'Failed to update post.' });
  }
});

apiRouter.delete('/posts/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const rows = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    const post = rows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const membership = await getMemberRole(post.communityId, userId);
    const isMod = membership?.role === 'owner' || membership?.role === 'moderator' || req.dbUser!.role === 'admin';
    if (post.authorId !== userId && !isMod) {
      return res.status(403).json({ error: 'Not authorized to delete this post.' });
    }

    await db.delete(posts).where(eq(posts.id, postId));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});

apiRouter.post('/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;

    const postRows = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    const post = postRows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const existing = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(postLikes).where(eq(postLikes.id, existing[0].id));
      await db
        .update(posts)
        .set({ likeCount: sql`GREATEST(${posts.likeCount} - 1, 0)` })
        .where(eq(posts.id, postId));
      return res.json({ liked: false });
    }

    await db.insert(postLikes).values({ postId, userId, reactionType: 'like' });
    await db
      .update(posts)
      .set({ likeCount: sql`${posts.likeCount} + 1` })
      .where(eq(posts.id, postId));

    if (post.authorId !== userId) {
      await db.insert(notifications).values({
        userId: post.authorId,
        actorId: userId,
        type: 'like',
        title: `${req.dbUser!.name} appreciated your post`,
        body: post.title,
        referenceType: 'post',
        referenceId: postId,
      });
    }

    res.json({ liked: true });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Failed to toggle reaction.' });
  }
});

apiRouter.post('/posts/:id/bookmark', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;

    const existing = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.postId, postId), eq(bookmarks.userId, userId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
      return res.json({ bookmarked: false });
    }

    await db.insert(bookmarks).values({ postId, userId });
    res.json({ bookmarked: true });
  } catch (error) {
    console.error('Bookmark error:', error);
    res.status(500).json({ error: 'Failed to toggle bookmark.' });
  }
});

apiRouter.post('/posts/:id/vote', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const { optionId } = req.body || {};

    const postRows = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    const post = postRows[0];
    if (!post || post.postType !== 'poll' || !post.pollOptions) {
      return res.status(404).json({ error: 'Poll not found.' });
    }

    const validOption = post.pollOptions.find((o) => o.id === optionId);
    if (!validOption) {
      return res.status(400).json({ error: 'Invalid poll option.' });
    }

    const existingVote = await db
      .select()
      .from(pollVotes)
      .where(and(eq(pollVotes.postId, postId), eq(pollVotes.userId, userId)))
      .limit(1);

    if (existingVote[0]?.optionId === optionId) {
      return res.json({ pollOptions: post.pollOptions, votedOptionId: optionId });
    }

    const updatedOptions = post.pollOptions.map((opt) => {
      let nextVotes = opt.votes;
      if (existingVote[0] && opt.id === existingVote[0].optionId) {
        nextVotes = Math.max(0, nextVotes - 1);
      }
      if (opt.id === optionId) {
        nextVotes += 1;
      }
      return { ...opt, votes: nextVotes };
    });

    await db
      .insert(pollVotes)
      .values({ postId, userId, optionId })
      .onConflictDoUpdate({
        target: [pollVotes.postId, pollVotes.userId],
        set: { optionId },
      });

    await db.update(posts).set({ pollOptions: updatedOptions }).where(eq(posts.id, postId));
    res.json({ pollOptions: updatedOptions, votedOptionId: optionId });
  } catch (error) {
    console.error('Poll vote error:', error);
    res.status(500).json({ error: 'Failed to record vote.' });
  }
});

apiRouter.get('/posts/:id/comments', optionalAuth, async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const rows = await db
      .select({
        comment: comments,
        author: {
          id: users.id,
          name: users.name,
          username: users.username,
          avatarUrl: users.avatarUrl,
          profession: users.profession,
        },
      })
      .from(comments)
      .innerJoin(users, eq(comments.authorId, users.id))
      .where(eq(comments.postId, postId))
      .orderBy(comments.createdAt)
      .limit(100);

    res.json({
      comments: rows.map((r) => ({
        ...r.comment,
        author: r.author,
      })),
    });
  } catch (error) {
    console.error('Load comments error:', error);
    res.status(500).json({ error: 'Failed to load comments.' });
  }
});

apiRouter.post('/posts/:id/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const { content, parentId } = req.body || {};

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }

    const postRows = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    const post = postRows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const commRows = await db.select().from(communities).where(eq(communities.id, post.communityId)).limit(1);
    if (commRows[0] && commRows[0].privacy !== 'public' && req.dbUser!.role !== 'admin') {
      const mem = await getMemberRole(post.communityId, userId);
      if (!mem || mem.status !== 'approved') {
        return res.status(403).json({ error: 'Approved community membership required to comment.' });
      }
    }

    const inserted = await db
      .insert(comments)
      .values({
        postId,
        authorId: userId,
        parentId: Number.isInteger(parentId) ? parentId : null,
        content: content.trim().slice(0, 1500),
      })
      .returning();

    await db
      .update(posts)
      .set({ commentCount: sql`${posts.commentCount} + 1` })
      .where(eq(posts.id, postId));

    if (post.authorId !== userId) {
      await db.insert(notifications).values({
        userId: post.authorId,
        actorId: userId,
        type: 'comment',
        title: `${req.dbUser!.name} commented on your post`,
        body: content.trim().slice(0, 100),
        referenceType: 'post',
        referenceId: postId,
      });
    }

    const userCommentCount = await db
      .select({ value: count() })
      .from(comments)
      .where(eq(comments.authorId, userId));
    if (Number(userCommentCount[0]?.value || 0) >= 5) {
      await awardBadge(userId, 'contributor', 'Active Contributor', 'Shared 5+ thoughtful comments in discussions.', 25);
    }

    res.status(201).json({ comment: inserted[0] });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Failed to add comment.' });
  }
});

apiRouter.post('/events', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { communityId, title, description, eventType, attendanceMode, venueOrLink, eventDate, attendeeLimit } =
      req.body || {};

    const cId = Number(communityId);
    if (!Number.isInteger(cId) || !title || !description || !venueOrLink || !eventDate) {
      return res.status(400).json({ error: 'Please complete all required event details.' });
    }

    const membership = await getMemberRole(cId, userId);
    if ((!membership || membership.status !== 'approved') && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Join the community before organizing an event.' });
    }

    const parsedDate = new Date(eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: 'Invalid event date.' });
    }

    const created = await db
      .insert(events)
      .values({
        communityId: cId,
        creatorId: userId,
        title: String(title).trim().slice(0, 120),
        description: String(description).trim().slice(0, 1500),
        eventType: typeof eventType === 'string' ? eventType : 'Workshop',
        attendanceMode: attendanceMode === 'physical' ? 'physical' : 'online',
        venueOrLink: String(venueOrLink).trim().slice(0, 220),
        eventDate: parsedDate,
        attendeeLimit: Math.max(5, Math.min(2000, Number(attendeeLimit) || 60)),
        goingCount: 1,
      })
      .returning();

    await db.insert(eventAttendees).values({
      eventId: created[0].id,
      userId,
      status: 'going',
    });

    res.status(201).json({ event: created[0] });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Failed to create event.' });
  }
});

apiRouter.post('/events/:id/rsvp', requireAuth, async (req: AuthRequest, res) => {
  try {
    const eventId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const { status } = req.body || {};

    const existing = await db
      .select()
      .from(eventAttendees)
      .where(and(eq(eventAttendees.eventId, eventId), eq(eventAttendees.userId, userId)))
      .limit(1);

    if (status === 'cancel') {
      if (existing[0]) {
        await db.delete(eventAttendees).where(eq(eventAttendees.id, existing[0].id));
        if (existing[0].status === 'going') {
          await db
            .update(events)
            .set({ goingCount: sql`GREATEST(${events.goingCount} - 1, 0)` })
            .where(eq(events.id, eventId));
        }
      }
      return res.json({ status: null });
    }

    const nextStatus = status === 'interested' ? 'interested' : 'going';
    const wasGoing = existing[0]?.status === 'going';

    await db
      .insert(eventAttendees)
      .values({ eventId, userId, status: nextStatus })
      .onConflictDoUpdate({
        target: [eventAttendees.eventId, eventAttendees.userId],
        set: { status: nextStatus },
      });

    if (!wasGoing && nextStatus === 'going') {
      await db
        .update(events)
        .set({ goingCount: sql`${events.goingCount} + 1` })
        .where(eq(events.id, eventId));
      await awardBadge(userId, 'event_enthusiast', 'Event Participant', 'RSVP’d to connect at a Careerfold Meet event.', 15);
    } else if (wasGoing && nextStatus === 'interested') {
      await db
        .update(events)
        .set({ goingCount: sql`GREATEST(${events.goingCount} - 1, 0)` })
        .where(eq(events.id, eventId));
    }

    res.json({ status: nextStatus });
  } catch (error) {
    console.error('RSVP error:', error);
    res.status(500).json({ error: 'Failed to update RSVP.' });
  }
});

apiRouter.post('/resources', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { communityId, title, description, resourceType, url } = req.body || {};
    const cId = Number(communityId);
    if (!Number.isInteger(cId) || !title || !description || !url || !isSafeUrl(url)) {
      return res.status(400).json({ error: 'Valid community, title, description, and https/http URL are required.' });
    }
    const membership = await getMemberRole(cId, userId);
    if ((!membership || membership.status !== 'approved') && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Join this community before sharing resources.' });
    }
    const created = await db
      .insert(resources)
      .values({
        communityId: cId,
        uploaderId: userId,
        title: String(title).trim().slice(0, 120),
        description: String(description).trim().slice(0, 500),
        resourceType: ['template', 'guide', 'pdf', 'video', 'link'].includes(resourceType) ? resourceType : 'link',
        url: String(url).trim().slice(0, 300),
      })
      .returning();

    res.status(201).json({ resource: created[0] });
  } catch (error) {
    console.error('Create resource error:', error);
    res.status(500).json({ error: 'Failed to add resource.' });
  }
});

apiRouter.post('/opportunities', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { communityId, title, companyOrCircle, opportunityType, location, compensation, description, applyUrl } =
      req.body || {};
    if (!title || !companyOrCircle || !description || !isSafeUrl(applyUrl)) {
      return res.status(400).json({ error: 'Title, organization/circle, and description are required.' });
    }
    const created = await db
      .insert(opportunities)
      .values({
        communityId: Number.isInteger(Number(communityId)) ? Number(communityId) : null,
        posterId: userId,
        title: String(title).trim().slice(0, 120),
        companyOrCircle: String(companyOrCircle).trim().slice(0, 80),
        opportunityType: ['freelance', 'job', 'internship', 'collaboration', 'mentorship'].includes(opportunityType)
          ? opportunityType
          : 'collaboration',
        location: typeof location === 'string' && location.trim() ? location.trim().slice(0, 80) : 'Remote',
        compensation:
          typeof compensation === 'string' && compensation.trim() ? compensation.trim().slice(0, 80) : 'Open / Negotiable',
        description: String(description).trim().slice(0, 1500),
        applyUrl: typeof applyUrl === 'string' && applyUrl.trim() ? applyUrl.trim() : null,
      })
      .returning();

    res.status(201).json({ opportunity: created[0] });
  } catch (error) {
    console.error('Create opportunity error:', error);
    res.status(500).json({ error: 'Failed to post opportunity.' });
  }
});

apiRouter.post('/members/:id/follow', requireAuth, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const userId = req.dbUser!.id;
    if (targetId === userId) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, userId), eq(follows.followingId, targetId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(follows).where(eq(follows.id, existing[0].id));
      return res.json({ following: false });
    }

    await db.insert(follows).values({ followerId: userId, followingId: targetId });
    await db.insert(notifications).values({
      userId: targetId,
      actorId: userId,
      type: 'follow',
      title: `${req.dbUser!.name} started following you`,
      body: 'View their profile or connect in Messages.',
      referenceType: 'user',
      referenceId: userId,
    });

    const followingCount = await db
      .select({ value: count() })
      .from(follows)
      .where(eq(follows.followerId, userId));
    if (Number(followingCount[0]?.value || 0) >= 3) {
      await awardBadge(userId, 'connector', 'Circle Connector', 'Connected with 3+ members across Careerfold.', 20);
    }

    res.json({ following: true });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ error: 'Failed to update follow status.' });
  }
});

apiRouter.get('/conversations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const myConvRows = await db
      .select()
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));

    const convIds = myConvRows.map((r) => r.conversationId);
    if (convIds.length === 0) {
      return res.json({ conversations: [] });
    }

    const convList = await db
      .select()
      .from(conversations)
      .where(inArray(conversations.id, convIds))
      .orderBy(desc(conversations.createdAt));

    const allMembers = await db
      .select({
        conversationId: conversationMembers.conversationId,
        user: {
          id: users.id,
          name: users.name,
          username: users.username,
          avatarUrl: users.avatarUrl,
          profession: users.profession,
        },
      })
      .from(conversationMembers)
      .innerJoin(users, eq(conversationMembers.userId, users.id))
      .where(inArray(conversationMembers.conversationId, convIds));

    const recentMessages = await db
      .select()
      .from(messages)
      .where(inArray(messages.conversationId, convIds))
      .orderBy(desc(messages.createdAt))
      .limit(100);

    res.json({
      conversations: convList.map((conv) => ({
        ...conv,
        participants: allMembers.filter((m) => m.conversationId === conv.id).map((m) => m.user),
        lastMessage: recentMessages.find((msg) => msg.conversationId === conv.id) || null,
      })),
    });
  } catch (error) {
    console.error('Fetch conversations error:', error);
    res.status(500).json({ error: 'Failed to load conversations.' });
  }
});

apiRouter.post('/conversations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { participantIds, title, type } = req.body || {};
    const uniqueOtherIds = Array.from(
      new Set(
        (Array.isArray(participantIds) ? participantIds : [])
          .map(Number)
          .filter((id) => Number.isInteger(id) && id !== userId)
      )
    );

    if (uniqueOtherIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one member to start a conversation.' });
    }

    if (uniqueOtherIds.length === 1 && type !== 'group') {
      const targetId = uniqueOtherIds[0];
      const myConvs = await db
        .select()
        .from(conversationMembers)
        .where(eq(conversationMembers.userId, userId));
      const myConvIds = myConvs.map((c) => c.conversationId);
      if (myConvIds.length > 0) {
        const shared = await db
          .select({ conversationId: conversationMembers.conversationId })
          .from(conversationMembers)
          .innerJoin(conversations, eq(conversationMembers.conversationId, conversations.id))
          .where(
            and(
              inArray(conversationMembers.conversationId, myConvIds),
              eq(conversationMembers.userId, targetId),
              eq(conversations.type, 'direct')
            )
          )
          .limit(1);

        if (shared[0]) {
          return res.json({ conversationId: shared[0].conversationId });
        }
      }
    }

    const convType = uniqueOtherIds.length > 1 || type === 'group' ? 'group' : 'direct';
    const created = await db
      .insert(conversations)
      .values({
        type: convType,
        title: convType === 'group' && typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : null,
      })
      .returning();

    const convId = created[0].id;
    await db.insert(conversationMembers).values([
      { conversationId: convId, userId },
      ...uniqueOtherIds.map((pid) => ({ conversationId: convId, userId: pid })),
    ]);

    res.status(201).json({ conversationId: convId });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Failed to start conversation.' });
  }
});

apiRouter.get('/conversations/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const convId = Number(req.params.id);
    const userId = req.dbUser!.id;

    const membership = await db
      .select()
      .from(conversationMembers)
      .where(and(eq(conversationMembers.conversationId, convId), eq(conversationMembers.userId, userId)))
      .limit(1);

    if (!membership[0]) {
      return res.status(403).json({ error: 'Private conversation access denied.' });
    }

    const rows = await db
      .select({
        message: messages,
        sender: {
          id: users.id,
          name: users.name,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, convId))
      .orderBy(messages.createdAt)
      .limit(150);

    res.json({
      messages: rows.map((r) => ({ ...r.message, sender: r.sender })),
    });
  } catch (error) {
    console.error('Fetch messages error:', error);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

apiRouter.post('/conversations/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const convId = Number(req.params.id);
    const userId = req.dbUser!.id;
    const { content, replyToId } = req.body || {};

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const members = await db
      .select()
      .from(conversationMembers)
      .where(eq(conversationMembers.conversationId, convId));

    if (!members.some((m) => m.userId === userId)) {
      return res.status(403).json({ error: 'Private conversation access denied.' });
    }

    const created = await db
      .insert(messages)
      .values({
        conversationId: convId,
        senderId: userId,
        content: content.trim().slice(0, 2000),
        replyToId: Number.isInteger(replyToId) ? replyToId : null,
      })
      .returning();

    const otherMembers = members.filter((m) => m.userId !== userId);
    if (otherMembers.length > 0) {
      await db.insert(notifications).values(
        otherMembers.map((m) => ({
          userId: m.userId,
          actorId: userId,
          type: 'message',
          title: `New message from ${req.dbUser!.name}`,
          body: content.trim().slice(0, 80),
          referenceType: 'conversation',
          referenceId: convId,
        }))
      );
    }

    res.status(201).json({ message: created[0] });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

apiRouter.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(40);
    res.json({ notifications: rows });
  } catch (error) {
    console.error('Fetch notifications error:', error);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

apiRouter.post('/notifications/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.dbUser!.id));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

apiRouter.post('/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { targetType, targetId, reason } = req.body || {};
    if (!['post', 'comment', 'user', 'message'].includes(targetType) || !Number.isInteger(Number(targetId)) || !reason) {
      return res.status(400).json({ error: 'Valid report target and reason are required.' });
    }
    const created = await db
      .insert(reports)
      .values({
        reporterId: req.dbUser!.id,
        targetType,
        targetId: Number(targetId),
        reason: String(reason).trim().slice(0, 500),
      })
      .returning();
    res.status(201).json({ report: created[0] });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Failed to submit report.' });
  }
});

apiRouter.get('/admin/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Platform administrator access required.' });
    }

    const [userCount, communityCount, postCount, eventCount, openReports, allUsers] = await Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(communities),
      db.select({ value: count() }).from(posts),
      db.select({ value: count() }).from(events),
      db
        .select({
          report: reports,
          reporter: { id: users.id, name: users.name, username: users.username },
        })
        .from(reports)
        .innerJoin(users, eq(reports.reporterId, users.id))
        .orderBy(desc(reports.createdAt))
        .limit(50),
      db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          email: users.email,
          profession: users.profession,
          role: users.role,
          points: users.points,
          isSuspended: users.isSuspended,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(50),
    ]);

    res.json({
      stats: {
        users: Number(userCount[0]?.value || 0),
        communities: Number(communityCount[0]?.value || 0),
        posts: Number(postCount[0]?.value || 0),
        events: Number(eventCount[0]?.value || 0),
      },
      reports: openReports.map((r) => ({ ...r.report, reporter: r.reporter })),
      users: allUsers,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load admin dashboard.' });
  }
});

apiRouter.post('/admin/reports/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Platform administrator access required.' });
    }
    const reportId = Number(req.params.id);
    const { status } = req.body || {};
    if (status !== 'resolved' && status !== 'dismissed') {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updated = await db.update(reports).set({ status }).where(eq(reports.id, reportId)).returning();
    if (status === 'resolved' && updated[0]?.targetType === 'post') {
      await db.delete(posts).where(eq(posts.id, updated[0].targetId));
    }
    res.json({ report: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update report.' });
  }
});

apiRouter.post('/admin/users/:id/suspend', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Platform administrator access required.' });
    }
    const targetId = Number(req.params.id);
    if (targetId === req.dbUser!.id) {
      return res.status(400).json({ error: 'Cannot suspend your own admin account.' });
    }
    const { suspend } = req.body || {};
    const updated = await db
      .update(users)
      .set({ isSuspended: Boolean(suspend) })
      .where(eq(users.id, targetId))
      .returning();
    res.json({ user: updated[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update suspension state.' });
  }
});

apiRouter.get('/cv', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(cvDocuments)
      .where(eq(cvDocuments.userId, req.dbUser!.id))
      .limit(1);
    res.json({ cvDocument: rows[0] || null });
  } catch (error) {
    console.error('Fetch CV error:', error);
    res.status(500).json({ error: 'Failed to load saved CV.' });
  }
});

apiRouter.post('/cv/arrange', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { targetRole, arrangementStyle, tone, rawNotes, opportunityId } = req.body || {};

    if (!rawNotes || typeof rawNotes !== 'string' || rawNotes.trim().length < 20) {
      return res.status(400).json({
        error: 'Please enter at least a few sentences of your experience, skills, or education notes.',
      });
    }

    const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const user = userRows[0];
    if (!user) return res.status(404).json({ error: 'User not found.' });

    let opportunityContext: string | undefined;
    if (Number.isInteger(Number(opportunityId))) {
      const oppRows = await db
        .select()
        .from(opportunities)
        .where(eq(opportunities.id, Number(opportunityId)))
        .limit(1);
      if (oppRows[0]) {
        opportunityContext = `${oppRows[0].title} at ${oppRows[0].companyOrCircle} (${oppRows[0].opportunityType}): ${oppRows[0].description}`;
      }
    }

    const safeStyle =
      arrangementStyle === 'skills-first' || arrangementStyle === 'executive-impact'
        ? arrangementStyle
        : 'reverse-chronological';
    const safeTone =
      tone === 'editorial' || tone === 'academic' ? tone : 'concise';

    const arrangedData = await arrangeCvWithGemini({
      fullName: user.name,
      email: user.email,
      location: user.location || '',
      profession: user.profession || '',
      website: user.website || '',
      targetRole: typeof targetRole === 'string' ? targetRole.trim().slice(0, 120) : '',
      arrangementStyle: safeStyle,
      tone: safeTone,
      rawNotes: rawNotes.trim().slice(0, 8000),
      opportunityContext,
    });

    const saved = await db
      .insert(cvDocuments)
      .values({
        userId,
        targetRole: typeof targetRole === 'string' ? targetRole.trim().slice(0, 120) : '',
        arrangementStyle: safeStyle,
        rawNotes: rawNotes.trim().slice(0, 8000),
        arrangedData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: cvDocuments.userId,
        set: {
          targetRole: typeof targetRole === 'string' ? targetRole.trim().slice(0, 120) : '',
          arrangementStyle: safeStyle,
          rawNotes: rawNotes.trim().slice(0, 8000),
          arrangedData,
          updatedAt: new Date(),
        },
      })
      .returning();

    await awardBadge(
      userId,
      'career_ready',
      'Career Ready',
      'Arranged and structured your CV using AI CV Studio.',
      20
    );

    res.json({ cvDocument: saved[0] });
  } catch (error: any) {
    console.error('AI CV arrange error:', error);
    const status = error?.status === 403 || error?.status === 400 ? error.status : 500;
    res.status(status).json({
      error: error?.message || 'Unable to arrange CV right now. Please try again.',
    });
  }
});

apiRouter.put('/cv', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const { arrangedData, targetRole, arrangementStyle, rawNotes } = req.body || {};
    if (!arrangedData || typeof arrangedData !== 'object' || Array.isArray(arrangedData)) {
      return res.status(400).json({ error: 'Valid CV data is required.' });
    }

    const raw = arrangedData as Record<string, unknown>;
    const sanitizedData = {
      fullName: typeof raw.fullName === 'string' ? raw.fullName.trim().slice(0, 120) : '',
      headline: typeof raw.headline === 'string' ? raw.headline.trim().slice(0, 160) : '',
      contactLine: typeof raw.contactLine === 'string' ? raw.contactLine.trim().slice(0, 240) : '',
      professionalSummary:
        typeof raw.professionalSummary === 'string' ? raw.professionalSummary.trim().slice(0, 1500) : '',
      sectionOrder: Array.isArray(raw.sectionOrder)
        ? raw.sectionOrder
            .filter((s): s is string => typeof s === 'string' && ['summary', 'skills', 'experience', 'projects', 'education'].includes(s))
            .slice(0, 5)
        : ['summary', 'experience', 'skills', 'projects', 'education'],
      coreSkills: Array.isArray(raw.coreSkills)
        ? raw.coreSkills.slice(0, 12).map((g: any) => ({
            category: typeof g?.category === 'string' ? g.category.slice(0, 80) : 'Skills',
            items: Array.isArray(g?.items)
              ? g.items.filter((i: unknown): i is string => typeof i === 'string').slice(0, 20).map((i: string) => i.slice(0, 60))
              : [],
          }))
        : [],
      experience: Array.isArray(raw.experience)
        ? raw.experience.slice(0, 15).map((exp: any) => ({
            role: typeof exp?.role === 'string' ? exp.role.slice(0, 120) : '',
            organization: typeof exp?.organization === 'string' ? exp.organization.slice(0, 120) : '',
            period: typeof exp?.period === 'string' ? exp.period.slice(0, 80) : '',
            location: typeof exp?.location === 'string' ? exp.location.slice(0, 80) : '',
            highlights: Array.isArray(exp?.highlights)
              ? exp.highlights.filter((h: unknown): h is string => typeof h === 'string').slice(0, 10).map((h: string) => h.slice(0, 400))
              : [],
          }))
        : [],
      education: Array.isArray(raw.education)
        ? raw.education.slice(0, 10).map((ed: any) => ({
            credential: typeof ed?.credential === 'string' ? ed.credential.slice(0, 140) : '',
            institution: typeof ed?.institution === 'string' ? ed.institution.slice(0, 140) : '',
            period: typeof ed?.period === 'string' ? ed.period.slice(0, 80) : '',
            details: typeof ed?.details === 'string' ? ed.details.slice(0, 300) : '',
          }))
        : [],
      projectsOrCertifications: Array.isArray(raw.projectsOrCertifications)
        ? raw.projectsOrCertifications.slice(0, 12).map((p: any) => ({
            title: typeof p?.title === 'string' ? p.title.slice(0, 120) : '',
            context: typeof p?.context === 'string' ? p.context.slice(0, 120) : '',
            impact: typeof p?.impact === 'string' ? p.impact.slice(0, 400) : '',
          }))
        : [],
      improvementNotes: Array.isArray(raw.improvementNotes)
        ? raw.improvementNotes.filter((n: unknown): n is string => typeof n === 'string').slice(0, 6).map((n: string) => n.slice(0, 300))
        : [],
      visualTemplate:
        raw.visualTemplate === 'modern' || raw.visualTemplate === 'compact'
          ? (raw.visualTemplate as 'modern' | 'compact')
          : ('classic' as const),
    };

    const safeStyle =
      arrangementStyle === 'skills-first' || arrangementStyle === 'executive-impact'
        ? arrangementStyle
        : arrangementStyle === 'reverse-chronological'
        ? 'reverse-chronological'
        : undefined;

    const updated = await db
      .insert(cvDocuments)
      .values({
        userId,
        targetRole: typeof targetRole === 'string' ? targetRole.trim().slice(0, 120) : '',
        arrangementStyle: safeStyle || 'reverse-chronological',
        rawNotes: typeof rawNotes === 'string' ? rawNotes.slice(0, 8000) : '',
        arrangedData: sanitizedData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: cvDocuments.userId,
        set: {
          arrangedData: sanitizedData,
          targetRole: typeof targetRole === 'string' ? targetRole.trim().slice(0, 120) : undefined,
          arrangementStyle: safeStyle,
          rawNotes: typeof rawNotes === 'string' ? rawNotes.slice(0, 8000) : undefined,
          updatedAt: new Date(),
        },
      })
      .returning();

    res.json({ cvDocument: updated[0] });
  } catch (error) {
    console.error('Save CV error:', error);
    res.status(500).json({ error: 'Failed to save CV edits.' });
  }
});

