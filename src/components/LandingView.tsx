import { ArrowRight, Calendar, Compass, Layers, MessageSquare, ShieldCheck, Users } from 'lucide-react';
import { CommunityItem, EventItem, OpportunityItem } from '../types';
import { CoverImage } from './Avatar';

interface LandingViewProps {
  communities: CommunityItem[];
  events: EventItem[];
  opportunities: OpportunityItem[];
  memberCount: number;
  postCount: number;
  onSignIn: () => void;
  onBrowsePublic: () => void;
  authLoading: boolean;
  authError: string | null;
}

export function LandingView({
  communities,
  events,
  opportunities,
  memberCount,
  postCount,
  onSignIn,
  onBrowsePublic,
  authLoading,
  authError,
}: LandingViewProps) {
  const featuredCommunities = communities.slice(0, 3);
  const featuredEvent = events[0];

  return (
    <div className="min-h-screen bg-[#F3F6FB] text-[#0B1324]">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#0B1324] whitespace-nowrap shrink-0"
          >
            Careerfold
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#pillars" className="hover:text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#communities" className="hover:text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Communities
            </a>
            <a href="#pricing" className="hover:text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Membership
            </a>
            <button
              type="button"
              onClick={onBrowsePublic}
              className="hover:text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Feed
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-6 pt-12 pb-12 lg:pt-16 lg:pb-14">
            <div className="grid lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div className="space-y-6">
                  <p className="text-sm font-semibold text-[#1D4ED8]">
                    Community Discovery · Professional Networking · Group Collaboration
                  </p>
                  <h1
                    className="font-display font-bold tracking-tight text-[#0B1324] leading-[1.08]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
                  >
                    Find your people. Join your circle. Grow together.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                    Careerfold replaces noisy feeds with organised communities built around shared
                    professions, skills, and goals—bringing discussions, live workshops, private
                    messaging, AI CV structuring, and real opportunities into one focused home.
                  </p>

                  {authError && (
                    <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
                      {authError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={onSignIn}
                      disabled={authLoading}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{authLoading ? 'Connecting Google...' : 'Get Started with Google'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onBrowsePublic}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1324] bg-[#F3F6FB] border border-slate-200 rounded-lg hover:border-[#1D4ED8]/40 hover:bg-blue-50/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Compass className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Preview Communities</span>
                    </button>
                  </div>
                </div>

                <div className="pt-8 mt-8 border-t border-slate-200/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                  <span>Public, Private &amp; Hidden Circles</span>
                  <span aria-hidden="true">·</span>
                  <span>Threaded Q&amp;A &amp; Polls</span>
                  <span aria-hidden="true">·</span>
                  <span>Peer Connect &amp; AI CV Studio</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-[#0B1324]">
                  <img
                    src="/src/assets/images/circleup_hero_community_1796637641795.jpg"
                    alt="Designers, developers, and founders collaborating together in a studio"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-Column Live Metric Strip below Hero Split — High-Contrast Midnight Navy Anchor */}
            <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 rounded-xl bg-[#0B1324] text-white divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
              <div className="p-6">
                <div className="text-2xl font-display font-bold text-white tabular-nums">
                  {communities.length}
                </div>
                <div className="text-sm text-blue-300 mt-1">Active Circles</div>
              </div>
              <div className="p-6">
                <div className="text-2xl font-display font-bold text-white tabular-nums">
                  {postCount}
                </div>
                <div className="text-sm text-emerald-300 mt-1">Community Discussions</div>
              </div>
              <div className="p-6">
                <div className="text-2xl font-display font-bold text-white tabular-nums">
                  {events.length}
                </div>
                <div className="text-sm text-amber-300 mt-1">Upcoming Meetups</div>
              </div>
              <div className="p-6">
                <div className="text-2xl font-display font-bold text-white tabular-nums">
                  {opportunities.length}
                </div>
                <div className="text-sm text-sky-300 mt-1">Open Opportunities</div>
              </div>
            </div>
          </div>
        </section>

        {/* Four Core Pillars */}
        <section id="pillars" className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1324]">
              Built around four pillars that turn conversations into real progress
            </h2>
            <p className="text-slate-600 mt-3 text-base leading-relaxed">
              From finding your niche discipline to collaborating on real projects, every part of
              Careerfold helps members connect with purpose.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 hover:border-[#1D4ED8]/40 transition-colors rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#1D4ED8]">01. Communities</span>
                <Users className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0B1324]">
                Dedicated spaces with clear rules and privacy
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create or join public, private, or hidden circles across 12 categories with pinned
                announcements, resource libraries, and member directories.
              </p>
            </div>

            <div className="bg-white border border-slate-200 hover:border-[#059669]/40 transition-colors rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#059669]">02. Conversations</span>
                <MessageSquare className="w-4 h-4 text-[#059669]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0B1324]">
                Structured discussions, polls, and private chat
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Publish visual critiques, technical Q&amp;As, live community polls, and continue
                collaborations in 1-to-1 and group private messages.
              </p>
            </div>

            <div className="bg-white border border-slate-200 hover:border-[#D97706]/40 transition-colors rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#D97706]">03. Experiences</span>
                <Calendar className="w-4 h-4 text-[#D97706]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0B1324]">
                Careerfold Meet workshops, webinars, and local meetups
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Coordinate virtual or physical sessions with capacity limits, one-click RSVPs, and
                calendar export so nothing gets lost in chat.
              </p>
            </div>

            <div className="bg-white border border-slate-200 hover:border-[#0284C7]/40 transition-colors rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#0284C7]">04. Opportunities</span>
                <Layers className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0B1324]">
                Opportunity Board, AI CV Studio, and Peer Connect
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Match with collaborators who share complementary skills, tailor your CV with AI for
                openings, and discover freelance work, roles, and mentorship cohorts.
              </p>
            </div>
          </div>
        </section>

        {/* Live Community Previews */}
        <section id="communities" className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1324]">
                Active circles ready for you to join
              </h2>
              <p className="text-slate-600 mt-2 text-base">
                Browse live communities across design, software engineering, and entrepreneurship.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowsePublic}
              className="text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore all {communities.length} communities →
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {featuredCommunities.map((circle) => (
              <article
                key={circle.id}
                onClick={onBrowsePublic}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#1D4ED8]/50 transition-colors cursor-pointer flex flex-col"
              >
                <CoverImage
                  src={circle.coverUrl}
                  alt={circle.name}
                  accentColor={circle.accentColor}
                  className="h-44 w-full"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-medium text-[#1D4ED8]">{circle.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{circle.privacy}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#0B1324] mt-1.5">
                      {circle.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {circle.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="tabular-nums font-medium text-slate-700">
                      {circle.memberCount} members
                    </span>
                    <span className="text-[#1D4ED8] font-semibold">View circle</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {featuredEvent && (
            <div className="mt-8 bg-[#0B1324] text-white rounded-xl overflow-hidden grid md:grid-cols-12 items-stretch border border-slate-800">
              <div className="md:col-span-5">
                <CoverImage
                  src={featuredEvent.bannerUrl}
                  alt={featuredEvent.title}
                  className="h-56 md:h-full w-full"
                />
              </div>
              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-emerald-300 font-semibold flex flex-wrap items-center gap-2">
                    <span>Upcoming Careerfold Meet</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredEvent.community.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-amber-300">
                      {new Date(featuredEvent.eventDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white mt-2">
                    {featuredEvent.title}
                  </h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    {featuredEvent.description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
                  <span className="text-xs text-slate-300 tabular-nums">
                    {featuredEvent.goingCount} of {featuredEvent.attendeeLimit} seats reserved ·{' '}
                    {memberCount} registered builders on Careerfold
                  </span>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    RSVP in Careerfold
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Membership & Revenue Model */}
        <section id="pricing" className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1324]">
              Start free, scale when your circle grows
            </h2>
            <p className="text-slate-600 mt-2 text-base">
              Every core community interaction is free at launch, with optional creator and
              organisation plans.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-medium text-slate-500">For individual members</p>
                <h3 className="font-display text-xl font-bold text-[#0B1324] mt-1">Free</h3>
                <div className="text-3xl font-display font-bold text-[#0B1324] mt-4 tabular-nums">
                  ₦0 <span className="text-sm font-normal text-slate-500">/ month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  <li>Create a personal skill &amp; interest profile</li>
                  <li>Join unlimited public communities</li>
                  <li>Publish posts, polls, and comments</li>
                  <li>1-to-1 messaging and free event RSVPs</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-2.5 px-4 text-sm font-semibold text-[#0B1324] border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Start Free Account
              </button>
            </div>

            <div className="bg-[#0B1324] text-white border border-[#1D4ED8] rounded-xl p-6 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-semibold text-blue-300">For active creators &amp; leads</p>
                <h3 className="font-display text-xl font-bold text-white mt-1">Careerfold Plus</h3>
                <div className="text-3xl font-display font-bold text-white mt-4 tabular-nums">
                  ₦2,500 <span className="text-sm font-normal text-slate-400">/ month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                  <li>Custom profile portfolio showcase</li>
                  <li>Community moderation &amp; growth analytics</li>
                  <li>Priority Peer Connect discovery placement</li>
                  <li>Paid workshop ticketing support</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#2563EB] transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-medium text-slate-500">For teams &amp; organisations</p>
                <h3 className="font-display text-xl font-bold text-[#0B1324] mt-1">
                  Careerfold Business
                </h3>
                <div className="text-3xl font-display font-bold text-[#0B1324] mt-4 tabular-nums">
                  ₦10,000 <span className="text-sm font-normal text-slate-500">/ month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  <li>Private &amp; hidden organisation circles</li>
                  <li>Multi-moderator team permissions</li>
                  <li>Dedicated Opportunity Board highlights</li>
                  <li>Event attendance &amp; retention reporting</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-2.5 px-4 text-sm font-semibold text-[#0B1324] border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Explore Organisation Tools
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#0B1324]">Careerfold</span>
            <span aria-hidden="true">·</span>
            <span>Find Your People. Join Your Circle. Grow Together.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
              Server-enforced privacy &amp; role controls
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
