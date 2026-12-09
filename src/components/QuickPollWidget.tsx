import { useState } from 'react';
import { BarChart3, Check, Plus, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { CommunityItem } from '../types';

interface QuickPollWidgetProps {
  communities: CommunityItem[];
  onClose: () => void;
  onPublished: () => Promise<void>;
}

const PULSE_PRESETS: {
  label: string;
  question: string;
  options: string[];
}[] = [
  {
    label: 'Weekly focus',
    question: 'What is your primary focus in your circle this week?',
    options: ['Shipping a project', 'Seeking design/code critique', 'Networking & mentorship'],
  },
  {
    label: 'Meetup timing',
    question: 'Best time for our next live Careerfold Meet workshop?',
    options: ['Weekday evening (6 PM)', 'Saturday morning', 'Async recorded breakdown'],
  },
  {
    label: 'Critique format',
    question: 'Which format helps you learn fastest?',
    options: ['Live teardown', 'Written thread feedback', 'Template & resource swap'],
  },
];

export function QuickPollWidget({
  communities,
  onClose,
  onPublished,
}: QuickPollWidgetProps) {
  const joined = communities.filter((c) => c.membership?.status === 'approved');
  const selectable = joined.length > 0 ? joined : communities.filter((c) => c.privacy === 'public');

  const [communityId, setCommunityId] = useState<number>(selectable[0]?.id || 0);
  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  const selectedCircle = communities.find((c) => c.id === communityId);

  const applyPreset = (preset: (typeof PULSE_PRESETS)[number]) => {
    setQuestion(preset.question);
    setOptions([...preset.options]);
    setError(null);
  };

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
  };

  const handleAddOption = () => {
    if (options.length >= 5) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanQuestion = question.trim();
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!communityId) {
      setError('Select a circle to post your quick poll.');
      return;
    }
    if (cleanQuestion.length < 3) {
      setError('Enter a poll question of at least 3 characters.');
      return;
    }
    if (cleanOptions.length < 2) {
      setError('Add at least 2 answer choices.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedCircle && !selectedCircle.membership && selectedCircle.privacy === 'public') {
        await apiFetch(`/api/communities/${communityId}/join`, { method: 'POST' });
      }
      await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          communityId,
          postType: 'poll',
          title: cleanQuestion,
          content: context.trim().length >= 5 ? context.trim() : 'Quick pulse check from the Home feed.',
          pollOptions: cleanOptions,
        }),
      });
      setPublished(true);
      await onPublished();
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err: any) {
      setError(err?.message || 'Could not publish quick poll.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 pt-5 border-t border-slate-800 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
          <BarChart3 className="w-4 h-4 text-[#10B981]" />
          <span>Instant Community Pulse Check</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-amber-400" /> Presets:
          </span>
          {PULSE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="text-xs text-rose-200 bg-rose-950/60 border border-rose-800/80 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8">
          <label className="sr-only" htmlFor="quick-poll-question">
            Poll question
          </label>
          <input
            id="quick-poll-question"
            type="text"
            required
            maxLength={140}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask your circle a quick question..."
            className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-900/90 border border-slate-700 text-white placeholder:text-slate-400 focus:outline-none focus:border-[#3B82F6]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="sr-only" htmlFor="quick-poll-circle">
            Target circle
          </label>
          <select
            id="quick-poll-circle"
            value={communityId}
            onChange={(e) => setCommunityId(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-900/90 border border-slate-700 text-white focus:outline-none focus:border-[#3B82F6]"
          >
            {selectable.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        {options.map((opt, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              required
              maxLength={80}
              value={opt}
              onChange={(e) => handleOptionChange(idx, e.target.value)}
              placeholder={`Choice ${idx + 1}`}
              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-slate-900/80 border border-slate-700 text-white placeholder:text-slate-400 focus:outline-none focus:border-[#3B82F6]"
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => handleRemoveOption(idx)}
                aria-label={`Remove choice ${idx + 1}`}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
        {options.length < 5 && (
          <button
            type="button"
            onClick={handleAddOption}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-dashed border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add choice
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <input
          type="text"
          maxLength={200}
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="Optional 1-line context for voters..."
          className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-slate-900/60 border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
        />

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || published}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {published ? (
              <>
                <Check className="w-3.5 h-3.5" /> Published
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Launching...' : 'Launch Poll'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
