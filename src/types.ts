export const COMMUNITY_CATEGORIES = [
  'Technology',
  'Design and Creativity',
  'Business and Entrepreneurship',
  'Education',
  'Sports',
  'Entertainment',
  'Gaming',
  'Health and Fitness',
  'Lifestyle',
  'Career and Professional Development',
  'Finance',
  'Science and Innovation',
] as const;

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

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  bio: string;
  location: string;
  profession: string;
  website: string;
  interests: string[];
  skills: string[];
  role: 'member' | 'admin';
  onboarded: boolean;
  points: number;
  notificationPrefs: NotificationPreferences;
  privacySettings: PrivacySettings;
  isSuspended: boolean;
  createdAt: string;
}

export interface BadgeItem {
  id: number;
  userId: number;
  badgeKey: string;
  badgeName: string;
  description: string;
  awardedAt: string;
}

export interface MemberDirectoryItem {
  id: number;
  name: string;
  username: string;
  avatarUrl: string | null;
  coverUrl?: string | null;
  bio: string;
  location: string;
  profession: string;
  website: string;
  interests: string[];
  skills: string[];
  points: number;
  role: 'member' | 'admin';
  badges: BadgeItem[];
  isFollowing: boolean;
}

export interface CommunityRule {
  title: string;
  description: string;
}

export interface CommunityMembership {
  id: number;
  communityId: number;
  userId: number;
  role: 'owner' | 'moderator' | 'member';
  status: 'approved' | 'pending' | 'suspended';
  joinedAt: string;
}

export interface CommunityItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  privacy: 'public' | 'private' | 'hidden';
  coverUrl: string | null;
  accentColor: string;
  rules: CommunityRule[];
  ownerId: number;
  memberCount: number;
  isFeatured: boolean;
  createdAt: string;
  membership: CommunityMembership | null;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface PostItem {
  id: number;
  communityId: number;
  authorId: number;
  title: string;
  content: string;
  postType: 'text' | 'image' | 'link' | 'question' | 'poll' | 'announcement';
  mediaUrl: string | null;
  linkUrl: string | null;
  pollOptions: PollOption[] | null;
  isPinned: boolean;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  author: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profession: string;
    points: number;
  };
  community: {
    id: number;
    name: string;
    slug: string;
    category: string;
    accentColor: string;
  };
  liked: boolean;
  bookmarked: boolean;
  votedOptionId: string | null;
}

export interface CommentItem {
  id: number;
  postId: number;
  authorId: number;
  parentId: number | null;
  content: string;
  createdAt: string;
  author: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profession: string;
  };
}

export interface EventItem {
  id: number;
  communityId: number;
  creatorId: number;
  title: string;
  description: string;
  eventType: string;
  attendanceMode: 'online' | 'physical';
  venueOrLink: string;
  bannerUrl: string | null;
  eventDate: string;
  attendeeLimit: number;
  goingCount: number;
  community: {
    id: number;
    name: string;
    category: string;
  };
  myStatus: 'going' | 'interested' | null;
}

export interface OpportunityItem {
  id: number;
  communityId: number | null;
  posterId: number;
  title: string;
  companyOrCircle: string;
  opportunityType: 'freelance' | 'job' | 'internship' | 'collaboration' | 'mentorship';
  location: string;
  compensation: string;
  description: string;
  applyUrl: string | null;
  createdAt: string;
  poster: {
    id: number;
    name: string;
    username: string;
    profession: string;
    avatarUrl: string | null;
  };
  community: { id: number; name: string } | null;
}

export interface ResourceItem {
  id: number;
  communityId: number;
  uploaderId: number;
  title: string;
  description: string;
  resourceType: 'template' | 'guide' | 'pdf' | 'video' | 'link';
  url: string;
  createdAt: string;
  uploader: { id: number; name: string; username: string };
  community: { id: number; name: string };
}

export interface NotificationItem {
  id: number;
  userId: number;
  actorId: number | null;
  type: string;
  title: string;
  body: string;
  referenceType: string | null;
  referenceId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface ConversationItem {
  id: number;
  type: 'direct' | 'group';
  title: string | null;
  createdAt: string;
  participants: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profession: string;
  }[];
  lastMessage: {
    id: number;
    content: string;
    senderId: number;
    createdAt: string;
  } | null;
}

export interface ChatMessageItem {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  replyToId: number | null;
  createdAt: string;
  sender: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
}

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

export interface CvDocumentRecord {
  id: number;
  userId: number;
  targetRole: string;
  arrangementStyle: 'reverse-chronological' | 'skills-first' | 'executive-impact';
  rawNotes: string;
  arrangedData: ArrangedCvData | null;
  updatedAt: string;
}

export interface BootstrapPayload {
  currentUser: UserProfile | null;
  communities: CommunityItem[];
  posts: PostItem[];
  events: EventItem[];
  opportunities: OpportunityItem[];
  resources: ResourceItem[];
  members: MemberDirectoryItem[];
  unreadNotifications: number;
}

export type AppView =
  | 'home'
  | 'explore'
  | 'my-circles'
  | 'community'
  | 'messages'
  | 'events'
  | 'opportunities'
  | 'cv-studio'
  | 'connect'
  | 'bookmarks'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin';
