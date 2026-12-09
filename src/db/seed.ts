import { and, count, eq, isNull, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  comments,
  communities,
  communityMembers,
  eventAttendees,
  events,
  follows,
  posts,
  resources,
  userBadges,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error('Seed check failed:', err);
  });
  return seedPromise;
}

async function backfillSeededCoverArt(): Promise<void> {
  await db
    .update(communities)
    .set({ coverUrl: '/src/assets/images/community_photo_cover_1796823220197.jpg' })
    .where(and(eq(communities.slug, 'visual-storytellers'), isNull(communities.coverUrl)));

  await db
    .update(communities)
    .set({ coverUrl: '/src/assets/images/community_research_cover_1796823220063.jpg' })
    .where(and(eq(communities.slug, 'academic-research-circle'), isNull(communities.coverUrl)));

  await db
    .update(events)
    .set({ bannerUrl: '/src/assets/images/event_tech_webinar_1796823220270.jpg' })
    .where(
      and(
        eq(events.title, 'PostgreSQL Indexing & Query Tuning for Social Feeds'),
        or(
          isNull(events.bannerUrl),
          eq(events.bannerUrl, '/src/assets/images/community_tech_cover_1796637643299.jpg')
        )
      )
    );

  await db
    .update(events)
    .set({ bannerUrl: '/src/assets/images/event_founders_meetup_1796823222082.jpg' })
    .where(
      and(
        or(
          eq(events.title, 'CircleMeet: Founder & Designer Co-Founder Speed Matching'),
          eq(events.title, 'Careerfold Meet: Founder & Designer Co-Founder Speed Matching')
        ),
        or(
          isNull(events.bannerUrl),
          eq(events.bannerUrl, '/src/assets/images/community_founders_cover_1796637642721.jpg')
        )
      )
    );

  await db
    .update(events)
    .set({ bannerUrl: '/src/assets/images/event_portfolio_clinic_1796823221834.jpg' })
    .where(
      and(
        eq(events.title, 'Async Portfolio Tear-Down & Career Q&A'),
        or(
          isNull(events.bannerUrl),
          eq(events.bannerUrl, '/src/assets/images/circleup_hero_community_1796637641795.jpg')
        )
      )
    );
}

async function runSeed(): Promise<void> {
  const existing = await db.select({ value: count() }).from(communities);
  if (Number(existing[0]?.value || 0) > 0) {
    await backfillSeededCoverArt();
    return;
  }

  const seededUsers = await db
    .insert(users)
    .values([
      {
        uid: 'seed_daniel_01',
        email: 'daniel.adeyemi@careerfold.community',
        name: 'Daniel Adeyemi',
        username: 'daniel_designs',
        bio: 'Brand & Visual Systems Designer crafting identities for modern African & global startups. Always open to critique swaps.',
        location: 'Lagos, Nigeria',
        profession: 'Brand & Graphic Designer',
        website: 'https://danieladeyemi.design',
        interests: ['Design & Creativity', 'Business & Entrepreneurship', 'Career & Professional Development'],
        skills: ['Brand Identity', 'Figma', 'Typography', 'Art Direction'],
        role: 'member',
        onboarded: true,
        points: 340,
      },
      {
        uid: 'seed_amara_02',
        email: 'amara.okafor@careerfold.community',
        name: 'Amara Okafor',
        username: 'amara_ux',
        bio: 'Staff Product Designer focused on design systems, accessible interfaces, and mentoring early-career creatives.',
        location: 'London, UK',
        profession: 'Product Designer',
        website: 'https://amara.studio',
        interests: ['Design & Creativity', 'Technology', 'Education'],
        skills: ['UI/UX Design', 'Design Systems', 'User Research', 'Prototyping'],
        role: 'member',
        onboarded: true,
        points: 495,
      },
      {
        uid: 'seed_tunde_03',
        email: 'tunde.bakare@careerfold.community',
        name: 'Tunde Bakare',
        username: 'tunde_builds',
        bio: 'Full-stack TypeScript & PostgreSQL engineer. Building fast community tools and mentoring junior devs.',
        location: 'Abuja, Nigeria',
        profession: 'Software Engineer',
        website: 'https://tunde.dev',
        interests: ['Technology', 'Science & Innovation', 'Career & Professional Development'],
        skills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'System Architecture'],
        role: 'member',
        onboarded: true,
        points: 420,
      },
      {
        uid: 'seed_elena_04',
        email: 'elena.vance@careerfold.community',
        name: 'Elena Vance',
        username: 'elena_founders',
        bio: 'Bootstrapped two B2B products to profitability. Host of weekly founder office hours and product teardowns.',
        location: 'Berlin, Germany',
        profession: 'Startup Founder',
        website: 'https://vanceventures.io',
        interests: ['Business & Entrepreneurship', 'Finance', 'Technology'],
        skills: ['Go-To-Market', 'Product Strategy', 'Fundraising', 'B2B Sales'],
        role: 'member',
        onboarded: true,
        points: 380,
      },
      {
        uid: 'seed_marcus_05',
        email: 'marcus.reid@careerfold.community',
        name: 'Marcus Reid',
        username: 'marcus_frames',
        bio: 'Documentary photographer & community storyteller. Exploring light, street portraiture, and editorial essays.',
        location: 'Toronto, Canada',
        profession: 'Photographer & Creator',
        website: 'https://marcusreid.photo',
        interests: ['Design & Creativity', 'Entertainment', 'Lifestyle'],
        skills: ['Editorial Photography', 'Lightroom', 'Storytelling', 'Art Curation'],
        role: 'member',
        onboarded: true,
        points: 275,
      },
      {
        uid: 'seed_maya_06',
        email: 'maya.chen@careerfold.community',
        name: 'Maya Chen',
        username: 'maya_growth',
        bio: 'Growth marketer & community strategist helping indie builders turn early users into loyal advocates.',
        location: 'Singapore',
        profession: 'Growth & Marketing Lead',
        website: 'https://mayachen.co',
        interests: ['Business & Entrepreneurship', 'Career & Professional Development', 'Education'],
        skills: ['Content Strategy', 'Community Ops', 'SEO', 'Lifecycle Marketing'],
        role: 'member',
        onboarded: true,
        points: 310,
      },
    ])
    .onConflictDoNothing()
    .returning();

  const allUsers =
    seededUsers.length > 0 ? seededUsers : await db.select().from(users).limit(6);
  const [daniel, amara, tunde, elena, marcus, maya] = allUsers;
  if (!daniel || !amara || !tunde || !elena || !marcus || !maya) return;

  const seededCommunities = await db
    .insert(communities)
    .values([
      {
        slug: 'design-craft-guild',
        name: 'Design & Craft Guild',
        description:
          'A welcoming studio for graphic designers, UI/UX practitioners, and visual storytellers sharing critiques, typography studies, and Figma workflows.',
        category: 'Design and Creativity',
        tags: ['UI/UX', 'Branding', 'Typography', 'Figma', 'Critique'],
        privacy: 'public',
        coverUrl: '/src/assets/images/community_design_cover_1796637642463.jpg',
        accentColor: '#1D4ED8',
        rules: [
          { title: 'Constructive Critique First', description: 'Always pair feedback with specific reasons and actionable suggestions.' },
          { title: 'Credit Original Work', description: 'Attribute inspirations, type foundries, and collaborators clearly.' },
          { title: 'No Unsolicited Spam', description: 'Share portfolio links inside feedback threads or the Opportunity Board.' },
        ],
        ownerId: amara.id,
        memberCount: 142,
        isFeatured: true,
      },
      {
        slug: 'fullstack-builders',
        name: 'Full-Stack Builders Circle',
        description:
          'Deep architectural discussions, code reviews, database design, and shipping logs for software engineers, indie hackers, and technical learners.',
        category: 'Technology',
        tags: ['TypeScript', 'PostgreSQL', 'React', 'Architecture', 'Open Source'],
        privacy: 'public',
        coverUrl: '/src/assets/images/community_tech_cover_1796637643299.jpg',
        accentColor: '#2563EB',
        rules: [
          { title: 'Share Context With Questions', description: 'Include your constraints, error details, and what you already tried.' },
          { title: 'Respect All Skill Levels', description: 'Beginners and staff engineers learn side by side here.' },
        ],
        ownerId: tunde.id,
        memberCount: 198,
        isFeatured: true,
      },
      {
        slug: 'founders-operators',
        name: 'Founders & Operators Hub',
        description:
          'Practical playbooks on customer discovery, pricing, early-stage hiring, and sustainable growth from builders shipping real businesses.',
        category: 'Business and Entrepreneurship',
        tags: ['Startups', 'Bootstrapping', 'Pricing', 'GTM', 'Partnerships'],
        privacy: 'public',
        coverUrl: '/src/assets/images/community_founders_cover_1796637642721.jpg',
        accentColor: '#059669',
        rules: [
          { title: 'Real Numbers, Real Lessons', description: 'Share candid post-mortems and verified metrics over vague hype.' },
          { title: 'Give Before Asking', description: 'Help fellow founders review landing pages or test products regularly.' },
        ],
        ownerId: elena.id,
        memberCount: 116,
        isFeatured: true,
      },
      {
        slug: 'career-mentorship-lab',
        name: 'Career & Mentorship Lab',
        description:
          'Portfolio reviews, interview prep, career pivots, and warm introductions connecting job seekers with experienced mentors across tech and design.',
        category: 'Career and Professional Development',
        tags: ['Mentorship', 'Portfolios', 'Interviews', 'Remote Work'],
        privacy: 'public',
        coverUrl: '/src/assets/images/circleup_hero_community_1796637641795.jpg',
        accentColor: '#D97706',
        rules: [
          { title: 'Be Specific in Asks', description: 'Clarify your target role, timeline, and the exact feedback you need.' },
        ],
        ownerId: maya.id,
        memberCount: 89,
        isFeatured: false,
      },
      {
        slug: 'visual-storytellers',
        name: 'Visual Storytellers & Photo',
        description:
          'Photographers, filmmakers, and visual essayists sharing lighting breakdowns, color grading notes, and weekend photo walks.',
        category: 'Entertainment',
        tags: ['Photography', 'Editorial', 'Lighting', 'Storytelling'],
        privacy: 'public',
        coverUrl: '/src/assets/images/community_photo_cover_1796823220197.jpg',
        accentColor: '#0F766E',
        rules: [
          { title: 'Share Camera & Lighting Notes', description: 'Include brief notes on your setup so members can learn from each frame.' },
        ],
        ownerId: marcus.id,
        memberCount: 64,
        isFeatured: false,
      },
      {
        slug: 'academic-research-circle',
        name: 'Students & Research Commons',
        description:
          'Collaborative study sessions, thesis accountability, and paper reading groups for university students and lifelong researchers.',
        category: 'Education',
        tags: ['Study Groups', 'Research', 'Writing', 'Scholarships'],
        privacy: 'private',
        coverUrl: '/src/assets/images/community_research_cover_1796823220063.jpg',
        accentColor: '#4F46E5',
        rules: [
          { title: 'Academic Integrity', description: 'Peer review and brainstorming are encouraged; never share plagiarized work.' },
        ],
        ownerId: daniel.id,
        memberCount: 53,
        isFeatured: false,
      },
    ])
    .onConflictDoNothing()
    .returning();

  const [designGuild, techCircle, foundersHub, careerLab, photoClub, studyCommons] = seededCommunities;
  if (!designGuild || !techCircle || !foundersHub || !careerLab || !photoClub || !studyCommons) return;

  await db
    .insert(communityMembers)
    .values([
      { communityId: designGuild.id, userId: amara.id, role: 'owner', status: 'approved' },
      { communityId: designGuild.id, userId: daniel.id, role: 'moderator', status: 'approved' },
      { communityId: designGuild.id, userId: marcus.id, role: 'member', status: 'approved' },
      { communityId: designGuild.id, userId: maya.id, role: 'member', status: 'approved' },
      { communityId: techCircle.id, userId: tunde.id, role: 'owner', status: 'approved' },
      { communityId: techCircle.id, userId: amara.id, role: 'member', status: 'approved' },
      { communityId: techCircle.id, userId: elena.id, role: 'member', status: 'approved' },
      { communityId: foundersHub.id, userId: elena.id, role: 'owner', status: 'approved' },
      { communityId: foundersHub.id, userId: maya.id, role: 'moderator', status: 'approved' },
      { communityId: foundersHub.id, userId: tunde.id, role: 'member', status: 'approved' },
      { communityId: foundersHub.id, userId: daniel.id, role: 'member', status: 'approved' },
      { communityId: careerLab.id, userId: maya.id, role: 'owner', status: 'approved' },
      { communityId: careerLab.id, userId: amara.id, role: 'member', status: 'approved' },
      { communityId: photoClub.id, userId: marcus.id, role: 'owner', status: 'approved' },
      { communityId: studyCommons.id, userId: daniel.id, role: 'owner', status: 'approved' },
    ])
    .onConflictDoNothing();

  const insertedPosts = await db
    .insert(posts)
    .values([
      {
        communityId: designGuild.id,
        authorId: amara.id,
        title: 'Welcome to December Critique Week — Share Your Work-in-Progress',
        content:
          'Drop a screenshot, brand concept, or flow you are refining this week. Mention the specific constraint you are solving so the circle can give sharp, actionable feedback.',
        postType: 'announcement',
        isPinned: true,
        likeCount: 24,
        commentCount: 2,
      },
      {
        communityId: designGuild.id,
        authorId: daniel.id,
        title: 'Refining a geometric wordmark & color hierarchy for a fintech circle',
        content:
          'I have been exploring a calmer violet-indigo and emerald palette to replace harsh neon gradients. How does the optical spacing feel on smaller mobile viewports?',
        postType: 'image',
        mediaUrl: '/src/assets/images/community_design_cover_1796637642463.jpg',
        likeCount: 19,
        commentCount: 2,
      },
      {
        communityId: designGuild.id,
        authorId: amara.id,
        title: 'Which design tool is your primary driver for UI/UX systems in 2026?',
        content:
          'Curious where our community stands right now—especially with multi-brand token workflows and open-source alternatives maturing fast.',
        postType: 'poll',
        pollOptions: [
          { id: 'opt_figma', text: 'Figma (Variables & Auto Layout)', votes: 42 },
          { id: 'opt_penpot', text: 'Penpot (Open-Source CSS Grid)', votes: 16 },
          { id: 'opt_framer', text: 'Framer (Design-to-Web)', votes: 11 },
          { id: 'opt_sketch', text: 'Sketch / Native Mac Workflows', votes: 5 },
        ],
        likeCount: 14,
        commentCount: 1,
      },
      {
        communityId: techCircle.id,
        authorId: tunde.id,
        title: 'How do you structure PostgreSQL relational schemas for threaded discussions?',
        content:
          'For communities with nested replies, do you prefer self-referencing parent_id with recursive CTEs, or materialized path strings for faster pagination?',
        postType: 'question',
        likeCount: 28,
        commentCount: 2,
      },
      {
        communityId: foundersHub.id,
        authorId: elena.id,
        title: 'Lessons from running 40 member interviews before writing a single line of code',
        content:
          'Most early founders build features before understanding why members return weekly. Our biggest unlock was switching from individual follows to shared community rituals.',
        postType: 'text',
        likeCount: 31,
        commentCount: 1,
      },
      {
        communityId: careerLab.id,
        authorId: maya.id,
        title: 'Open Resource: 2026 Product & Design Portfolio Case Study Checklist',
        content:
          'Put together a concise checklist covering problem framing, tradeoffs, accessibility checks, and measurable outcomes that hiring managers actually read.',
        postType: 'link',
        linkUrl: 'https://careerfold.community/guides/portfolio-checklist',
        likeCount: 22,
        commentCount: 0,
      },
    ])
    .returning();

  const [p1, p2, p3, p4, p5] = insertedPosts;
  if (p1 && p2 && p3 && p4 && p5) {
    const parentComment = await db
      .insert(comments)
      .values({
        postId: p2.id,
        authorId: amara.id,
        content:
          'The violet-indigo primary paired with calm off-white surfaces feels remarkably balanced. Try tightening the tracking by -0.02em on display headlines.',
      })
      .returning();

    await db.insert(comments).values([
      {
        postId: p2.id,
        authorId: daniel.id,
        parentId: parentComment[0]?.id ?? null,
        content: 'Great catch Amara—testing -0.02em on Plus Jakarta Sans now and it immediately reads sharper.',
      },
      {
        postId: p1.id,
        authorId: marcus.id,
        content: 'Excited to share three editorial landing layouts tomorrow morning!',
      },
      {
        postId: p1.id,
        authorId: maya.id,
        content: 'I can review any onboarding copy or value-proposition headlines for founders posting here.',
      },
      {
        postId: p3.id,
        authorId: daniel.id,
        content: 'Figma remains my daily driver for client handoffs, though Penpot’s CSS grid layout engine is seriously impressive.',
      },
      {
        postId: p4.id,
        authorId: elena.id,
        content: 'Self-referencing parent_id with bounded limit queries works cleanly up to 2-3 nesting levels and keeps Drizzle types straightforward.',
      },
      {
        postId: p4.id,
        authorId: amara.id,
        content: 'Agreed—from a UX standpoint, capping visual indentation at 2 levels also keeps mobile threads readable.',
      },
      {
        postId: p5.id,
        authorId: tunde.id,
        content: 'Weekly community rituals beat vanity follower counts every time.',
      },
    ]);
  }

  const now = Date.now();
  const seededEvents = await db
    .insert(events)
    .values([
      {
        communityId: designGuild.id,
        creatorId: amara.id,
        title: 'Live Branding & Visual Identity Critique Workshop',
        description:
          'Bring a brand board, logo sketch, or UI system to our interactive studio workshop. We will pair designers in small breakout circles for live feedback.',
        eventType: 'Workshop',
        attendanceMode: 'physical',
        venueOrLink: 'Studio Loft 4B, Victoria Island & Live Stream',
        bannerUrl: '/src/assets/images/event_branding_workshop_1796637643989.jpg',
        eventDate: new Date(now + 4 * 24 * 60 * 60 * 1000),
        attendeeLimit: 45,
        goingCount: 28,
      },
      {
        communityId: techCircle.id,
        creatorId: tunde.id,
        title: 'PostgreSQL Indexing & Query Tuning for Social Feeds',
        description:
          'Hands-on engineering session walking through composite indexes, cursor pagination, and keeping p95 feed queries under 20ms.',
        eventType: 'Webinar',
        attendanceMode: 'online',
        venueOrLink: 'https://meet.careerfold.app/pg-tuning-session',
        bannerUrl: '/src/assets/images/event_tech_webinar_1796823220270.jpg',
        eventDate: new Date(now + 7 * 24 * 60 * 60 * 1000),
        attendeeLimit: 120,
        goingCount: 64,
      },
      {
        communityId: foundersHub.id,
        creatorId: elena.id,
        title: 'Careerfold Meet: Founder & Designer Co-Founder Speed Matching',
        description:
          'Structured 1-on-1 lightning introductions pairing technical builders with product designers and growth operators looking for collaborators.',
        eventType: 'Networking',
        attendanceMode: 'online',
        venueOrLink: 'https://meet.careerfold.app/careerfold-meet-founders',
        bannerUrl: '/src/assets/images/event_founders_meetup_1796823222082.jpg',
        eventDate: new Date(now + 10 * 24 * 60 * 60 * 1000),
        attendeeLimit: 60,
        goingCount: 41,
      },
      {
        communityId: careerLab.id,
        creatorId: maya.id,
        title: 'Async Portfolio Tear-Down & Career Q&A',
        description:
          'Submit your portfolio or GitHub profile ahead of time for a supportive 10-minute walkthrough with hiring leads.',
        eventType: 'Study Session',
        attendanceMode: 'online',
        venueOrLink: 'https://meet.careerfold.app/portfolio-clinic',
        bannerUrl: '/src/assets/images/event_portfolio_clinic_1796823221834.jpg',
        eventDate: new Date(now + 14 * 24 * 60 * 60 * 1000),
        attendeeLimit: 80,
        goingCount: 33,
      },
    ])
    .returning();

  if (seededEvents[0]) {
    await db
      .insert(eventAttendees)
      .values([
        { eventId: seededEvents[0].id, userId: daniel.id, status: 'going' },
        { eventId: seededEvents[0].id, userId: marcus.id, status: 'going' },
      ])
      .onConflictDoNothing();
  }

  await db.insert(resources).values([
    {
      communityId: designGuild.id,
      uploaderId: amara.id,
      title: 'Editorial Grid & Typography Scale Kit (Figma)',
      description: 'Ready-to-use 12-column desktop & mobile type scales with WCAG AA contrast tokens.',
      resourceType: 'template',
      url: 'https://www.figma.com/community',
    },
    {
      communityId: techCircle.id,
      uploaderId: tunde.id,
      title: 'PostgreSQL Relational Modeling & Drizzle Patterns',
      description: 'Concise reference covering foreign keys, cursor pagination, and avoiding N+1 queries.',
      resourceType: 'guide',
      url: 'https://orm.drizzle.team/docs/overview',
    },
    {
      communityId: foundersHub.id,
      uploaderId: elena.id,
      title: 'Customer Discovery Interview Script (PDF)',
      description: '18 non-leading questions to uncover real workflow pain points without pitching.',
      resourceType: 'pdf',
      url: 'https://careerfold.community/resources/discovery-script.pdf',
    },
    {
      communityId: careerLab.id,
      uploaderId: maya.id,
      title: 'How to Present Design & Engineering Tradeoffs in Interviews',
      description: '22-minute recorded breakdown with real slide deck examples.',
      resourceType: 'video',
      url: 'https://careerfold.community/resources/tradeoffs-talk',
    },
  ]);

  await db
    .insert(follows)
    .values([
      { followerId: daniel.id, followingId: amara.id },
      { followerId: daniel.id, followingId: tunde.id },
      { followerId: amara.id, followingId: daniel.id },
      { followerId: tunde.id, followingId: elena.id },
    ])
    .onConflictDoNothing();

  await db
    .insert(userBadges)
    .values([
      {
        userId: amara.id,
        badgeKey: 'community_builder',
        badgeName: 'Community Builder',
        description: 'Created and nurtured an active Careerfold community.',
      },
      {
        userId: amara.id,
        badgeKey: 'top_contributor',
        badgeName: 'Top Contributor',
        description: 'Recognized for high-impact critiques and community mentorship.',
      },
      {
        userId: daniel.id,
        badgeKey: 'first_step',
        badgeName: 'First Step',
        description: 'Published your first community discussion post.',
      },
      {
        userId: tunde.id,
        badgeKey: 'community_builder',
        badgeName: 'Community Builder',
        description: 'Created and nurtured an active Careerfold community.',
      },
      {
        userId: elena.id,
        badgeKey: 'connector',
        badgeName: 'Connector',
        description: 'Connected founders, designers, and engineers across circles.',
      },
    ])
    .onConflictDoNothing();
}
