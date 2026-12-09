import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { COMMUNITY_CATEGORIES, CommunityItem, UserProfile } from '../types';
import { apiFetch } from '../lib/api';

interface OnboardingModalProps {
  user: UserProfile;
  communities: CommunityItem[];
  onComplete: () => Promise<void>;
}

const SUGGESTED_SKILLS = [
  'UI/UX Design',
  'Brand Identity',
  'TypeScript',
  'React',
  'PostgreSQL',
  'Product Strategy',
  'Growth Marketing',
  'Photography',
  'Copywriting',
  'Data Analysis',
  'Project Management',
  'Mentorship',
];

export function OnboardingModal({ user, communities, onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [profession, setProfession] = useState(user.profession || '');
  const [location, setLocation] = useState(user.location || '');
  const [bio, setBio] = useState(user.bio || '');
  const [interests, setInterests] = useState<string[]>(
    user.interests.length > 0 ? user.interests : ['Design and Creativity', 'Technology']
  );
  const [skills, setSkills] = useState<string[]>(user.skills || []);
  const [selectedCircles, setSelectedCircles] = useState<number[]>(
    communities.filter((c) => c.privacy === 'public').slice(0, 2).map((c) => c.id)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const recommendedCommunities = communities
    .filter((c) => c.privacy === 'public')
    .sort((a, b) => {
      const aMatch = interests.includes(a.category) ? 1 : 0;
      const bMatch = interests.includes(b.category) ? 1 : 0;
      return bMatch - aMatch || b.memberCount - a.memberCount;
    });

  const handleFinish = async () => {
    setSaving(true);
    setError(null);
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          username,
          profession,
          location,
          bio,
          interests,
          skills,
          onboarded: true,
          joinCommunityIds: selectedCircles,
        }),
      });
      await onComplete();
    } catch (err: any) {
      setError(err.message || 'Could not save onboarding profile.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1324]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 my-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <p className="font-mono text-xs text-[#1D4ED8] font-medium">
              Step {step} of 3
            </p>
            <h2 className="font-display text-xl font-bold text-[#0B1324] dark:text-white mt-0.5">
              {step === 1 && 'Set up your member identity'}
              {step === 2 && 'Select your interests & skills'}
              {step === 3 && 'Recommended circles for you'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            disabled={saving}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            Skip for now
          </button>
        </div>

        {error && (
          <div className="text-sm text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg px-4 py-2.5">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Profession or Role
                </label>
                <input
                  type="text"
                  placeholder="e.g. Graphic Designer, Software Engineer"
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Location (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lagos, London, Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Short Bio
              </label>
              <textarea
                rows={3}
                placeholder="What are you building, learning, or hoping to share?"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1324] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Topics &amp; Community Categories
              </label>
              <div className="flex flex-wrap gap-2">
                {COMMUNITY_CATEGORIES.map((cat) => {
                  const active = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Your Skills (used for Peer Connect matching)
              </label>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_SKILLS.map((skill) => {
                  const active = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(skills, setSkills, skill)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B1324] dark:bg-white text-white dark:text-[#0B1324] border-transparent'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {recommendedCommunities.map((circle) => {
              const selected = selectedCircles.includes(circle.id);
              const matched = interests.includes(circle.category);
              return (
                <button
                  key={circle.id}
                  type="button"
                  onClick={() =>
                    setSelectedCircles(
                      selected
                        ? selectedCircles.filter((id) => id !== circle.id)
                        : [...selectedCircles, circle.id]
                    )
                  }
                  className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                    selected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 dark:bg-[#1D4ED8]/15'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{circle.category}</span>
                      {matched && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#059669] font-medium inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Recommended match
                          </span>
                        </>
                      )}
                    </div>
                    <div className="font-display font-semibold text-sm text-[#0B1324] dark:text-white">
                      {circle.name}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {circle.description}
                    </p>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-1 border ${
                      selected
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0B1324] cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving profile...' : 'Enter Careerfold'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
