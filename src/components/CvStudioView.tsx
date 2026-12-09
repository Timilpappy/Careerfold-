import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns2,
  Copy,
  Edit3,
  FileText,
  LayoutList,
  Printer,
  RefreshCw,
  Rows3,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  ArrangedCvData,
  CvDocumentRecord,
  OpportunityItem,
  UserProfile,
} from '../types';
import { apiFetch } from '../lib/api';

type CvVisualTemplate = 'classic' | 'modern' | 'compact';

const CV_TEMPLATES: {
  id: CvVisualTemplate;
  name: string;
  subtitle: string;
  icon: typeof FileText;
}[] = [
  {
    id: 'classic',
    name: 'Classic Editorial',
    subtitle: 'Single-column clarity',
    icon: LayoutList,
  },
  {
    id: 'modern',
    name: 'Modern Two-Column',
    subtitle: 'Sidebar skills & timeline',
    icon: Columns2,
  },
  {
    id: 'compact',
    name: 'Compact Tech',
    subtitle: 'Dense ATS-ready layout',
    icon: Rows3,
  },
];

interface CvStudioViewProps {
  currentUser: UserProfile | null;
  opportunities: OpportunityItem[];
  preselectedOpportunityId: number | null;
  onRequireAuth: () => void;
  onRefreshProfile: () => Promise<void>;
}

const SECTION_LABELS: Record<string, string> = {
  summary: 'Professional Summary',
  skills: 'Core Skills & Capabilities',
  experience: 'Experience',
  projects: 'Projects & Certifications',
  education: 'Education',
};

function cvToPlainText(cv: ArrangedCvData): string {
  const lines: string[] = [
    cv.fullName.toUpperCase(),
    cv.headline,
    cv.contactLine,
    '',
  ];

  for (const key of cv.sectionOrder) {
    if (key === 'summary' && cv.professionalSummary) {
      lines.push('PROFESSIONAL SUMMARY', cv.professionalSummary, '');
    } else if (key === 'skills' && cv.coreSkills.length > 0) {
      lines.push('CORE SKILLS');
      cv.coreSkills.forEach((group) => {
        lines.push(`${group.category}: ${group.items.join(', ')}`);
      });
      lines.push('');
    } else if (key === 'experience' && cv.experience.length > 0) {
      lines.push('EXPERIENCE');
      cv.experience.forEach((exp) => {
        lines.push(`${exp.role} — ${exp.organization} (${exp.period}${exp.location ? `, ${exp.location}` : ''})`);
        exp.highlights.forEach((h) => lines.push(`• ${h}`));
        lines.push('');
      });
    } else if (key === 'projects' && cv.projectsOrCertifications.length > 0) {
      lines.push('PROJECTS & CERTIFICATIONS');
      cv.projectsOrCertifications.forEach((p) => {
        lines.push(`${p.title} (${p.context}) — ${p.impact}`);
      });
      lines.push('');
    } else if (key === 'education' && cv.education.length > 0) {
      lines.push('EDUCATION');
      cv.education.forEach((ed) => {
        lines.push(`${ed.credential}, ${ed.institution} (${ed.period})${ed.details ? ` — ${ed.details}` : ''}`);
      });
      lines.push('');
    }
  }
  return lines.join('\n').trim();
}

export function CvStudioView({
  currentUser,
  opportunities,
  preselectedOpportunityId,
  onRequireAuth,
  onRefreshProfile,
}: CvStudioViewProps) {
  const [targetRole, setTargetRole] = useState('');
  const [arrangementStyle, setArrangementStyle] = useState<
    'reverse-chronological' | 'skills-first' | 'executive-impact'
  >('reverse-chronological');
  const [tone, setTone] = useState<'concise' | 'editorial' | 'academic'>('concise');
  const [visualTemplate, setVisualTemplate] = useState<CvVisualTemplate>('classic');
  const [opportunityId, setOpportunityId] = useState<string>(
    preselectedOpportunityId ? String(preselectedOpportunityId) : ''
  );
  const [rawNotes, setRawNotes] = useState('');

  const [arranged, setArranged] = useState<ArrangedCvData | null>(null);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [syncedProfile, setSyncedProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedOpportunityId) {
      setOpportunityId(String(preselectedOpportunityId));
      const matched = opportunities.find((o) => o.id === preselectedOpportunityId);
      if (matched) setTargetRole(matched.title);
    }
  }, [preselectedOpportunityId, opportunities]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    setLoadingSaved(true);
    apiFetch<{ cvDocument: CvDocumentRecord | null }>('/api/cv')
      .then((res) => {
        if (!active) return;
        if (res.cvDocument) {
          setTargetRole(res.cvDocument.targetRole || '');
          setArrangementStyle(res.cvDocument.arrangementStyle || 'reverse-chronological');
          setRawNotes(res.cvDocument.rawNotes || '');
          setArranged(res.cvDocument.arrangedData || null);
          const savedTpl = res.cvDocument.arrangedData?.visualTemplate;
          if (savedTpl === 'classic' || savedTpl === 'modern' || savedTpl === 'compact') {
            setVisualTemplate(savedTpl);
          }
        } else {
          const starter = [
            currentUser.profession ? `Current Role: ${currentUser.profession}` : '',
            currentUser.bio ? `About: ${currentUser.bio}` : '',
            currentUser.skills.length > 0 ? `Skills: ${currentUser.skills.join(', ')}` : '',
            currentUser.interests.length > 0
              ? `Focus Areas: ${currentUser.interests.join(', ')}`
              : '',
          ]
            .filter(Boolean)
            .join('\n');
          setRawNotes(starter);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
        <FileText className="w-8 h-8 text-[#1D4ED8] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
          AI CV Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          Sign in with Google to turn messy career notes into a cleanly structured, tailored CV
          and export it with custom visual layouts.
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

  const handleImportProfile = () => {
    const profileSnippet = [
      currentUser.profession ? `Role / Profession: ${currentUser.profession}` : '',
      currentUser.location ? `Location: ${currentUser.location}` : '',
      currentUser.bio ? `Bio & Focus: ${currentUser.bio}` : '',
      currentUser.skills.length > 0 ? `Core Skills: ${currentUser.skills.join(', ')}` : '',
      currentUser.interests.length > 0 ? `Industries: ${currentUser.interests.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setRawNotes((prev) =>
      prev.trim() ? `${profileSnippet}\n\n${prev.trim()}` : profileSnippet
    );
    if (!targetRole && currentUser.profession) {
      setTargetRole(currentUser.profession);
    }
  };

  const persistArrangedChanges = async (nextCv: ArrangedCvData) => {
    setArranged(nextCv);
    setSavingEdits(true);
    setError(null);
    try {
      await apiFetch('/api/cv', {
        method: 'PUT',
        body: JSON.stringify({
          arrangedData: nextCv,
          targetRole,
          arrangementStyle,
          rawNotes,
        }),
      });
    } catch (err: any) {
      setError(err.message || 'Could not save CV changes.');
    } finally {
      setSavingEdits(false);
    }
  };

  const handleSelectTemplate = async (nextTemplate: CvVisualTemplate) => {
    setVisualTemplate(nextTemplate);
    if (arranged) {
      await persistArrangedChanges({ ...arranged, visualTemplate: nextTemplate });
    }
  };

  const handleArrange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setArranging(true);
    setSyncedProfile(false);
    try {
      const res = await apiFetch<{ cvDocument: CvDocumentRecord }>('/api/cv/arrange', {
        method: 'POST',
        body: JSON.stringify({
          targetRole,
          arrangementStyle,
          tone,
          rawNotes,
          opportunityId: opportunityId ? Number(opportunityId) : undefined,
        }),
      });
      const nextArranged = res.cvDocument.arrangedData
        ? { ...res.cvDocument.arrangedData, visualTemplate }
        : null;
      setArranged(nextArranged);
      setEditing(false);
      if (nextArranged && visualTemplate !== 'classic') {
        await apiFetch('/api/cv', {
          method: 'PUT',
          body: JSON.stringify({
            arrangedData: nextArranged,
            targetRole,
            arrangementStyle,
            rawNotes,
          }),
        }).catch(() => {});
      }
      await onRefreshProfile();
    } catch (err: any) {
      setError(err.message || 'Could not arrange CV right now.');
    } finally {
      setArranging(false);
    }
  };

  const moveSection = async (index: number, direction: -1 | 1) => {
    if (!arranged) return;
    const nextOrder = [...arranged.sectionOrder];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= nextOrder.length) return;
    const [item] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, item);
    await persistArrangedChanges({ ...arranged, sectionOrder: nextOrder, visualTemplate });
  };

  const handleCopyText = () => {
    if (!arranged) return;
    navigator.clipboard?.writeText(cvToPlainText(arranged)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSyncToProfile = async () => {
    if (!arranged) return;
    setError(null);
    try {
      const flatSkills = Array.from(
        new Set(arranged.coreSkills.flatMap((g) => g.items).filter(Boolean))
      ).slice(0, 15);
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          profession: arranged.headline.slice(0, 80),
          bio: arranged.professionalSummary.slice(0, 400),
          skills: flatSkills.length > 0 ? flatSkills : undefined,
        }),
      });
      await onRefreshProfile();
      setSyncedProfile(true);
    } catch (err: any) {
      setError(err.message || 'Could not sync CV details to your profile.');
    }
  };

  const hasSectionContent = (sectionKey: string, cv: ArrangedCvData) =>
    (sectionKey === 'summary' && Boolean(cv.professionalSummary)) ||
    (sectionKey === 'skills' && cv.coreSkills.length > 0) ||
    (sectionKey === 'experience' && cv.experience.length > 0) ||
    (sectionKey === 'projects' && cv.projectsOrCertifications.length > 0) ||
    (sectionKey === 'education' && cv.education.length > 0);

  const renderSectionBody = (sectionKey: string, cv: ArrangedCvData, tpl: CvVisualTemplate) => {
    if (sectionKey === 'summary') {
      return editing ? (
        <textarea
          rows={3}
          value={cv.professionalSummary}
          onChange={(e) => setArranged({ ...cv, professionalSummary: e.target.value })}
          onBlur={() => persistArrangedChanges(cv)}
          className="w-full text-sm leading-relaxed px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-transparent"
        />
      ) : (
        <p
          className={`${
            tpl === 'compact' ? 'text-[13px] leading-snug' : 'text-sm leading-relaxed'
          } text-slate-700 dark:text-slate-300 print:text-slate-700`}
        >
          {cv.professionalSummary}
        </p>
      );
    }

    if (sectionKey === 'skills') {
      if (tpl === 'compact') {
        return (
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
            {cv.coreSkills.map((group, gi) => (
              <div key={gi} className="text-[13px] text-slate-700 dark:text-slate-300 print:text-slate-700">
                <span className="font-semibold text-[#0B1324] dark:text-white print:text-[#0B1324]">
                  {group.category}:{' '}
                </span>
                <span>{group.items.join(' · ')}</span>
              </div>
            ))}
          </div>
        );
      }
      if (tpl === 'modern') {
        return (
          <div className="space-y-3">
            {cv.coreSkills.map((group, gi) => (
              <div key={gi} className="space-y-1">
                <div className="text-xs font-semibold text-[#0B1324] dark:text-white print:text-[#0B1324]">
                  {group.category}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 print:text-slate-700 leading-relaxed">
                  {group.items.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        );
      }
      return (
        <div className="space-y-1.5">
          {cv.coreSkills.map((group, gi) => (
            <div key={gi} className="text-sm text-slate-700 dark:text-slate-300 print:text-slate-700">
              <span className="font-semibold text-[#0B1324] dark:text-white print:text-[#0B1324]">
                {group.category}:{' '}
              </span>
              <span>{group.items.join(' · ')}</span>
            </div>
          ))}
        </div>
      );
    }

    if (sectionKey === 'experience') {
      return (
        <div className={tpl === 'compact' ? 'space-y-3' : 'space-y-4'}>
          {cv.experience.map((exp, ei) => (
            <div key={ei} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span
                    className={`font-display font-bold ${
                      tpl === 'compact' ? 'text-[13px]' : 'text-sm'
                    } text-[#0B1324] dark:text-white print:text-[#0B1324]`}
                  >
                    {exp.role}
                  </span>
                  <span
                    className={`${
                      tpl === 'compact' ? 'text-[13px]' : 'text-sm'
                    } text-slate-600 dark:text-slate-400 print:text-slate-600`}
                  >
                    {' '}
                    · {exp.organization}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500 print:text-slate-500 tabular-nums">
                  {exp.period}
                  {exp.location ? ` · ${exp.location}` : ''}
                </span>
              </div>
              <ul
                className={`list-disc pl-4 space-y-0.5 ${
                  tpl === 'compact' ? 'text-[13px]' : 'text-sm'
                } text-slate-700 dark:text-slate-300 print:text-slate-700`}
              >
                {exp.highlights.map((h, hi) => (
                  <li key={hi} className={tpl === 'compact' ? 'leading-snug' : 'leading-relaxed'}>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }

    if (sectionKey === 'projects') {
      return (
        <div className={tpl === 'compact' ? 'space-y-2' : 'space-y-2.5'}>
          {cv.projectsOrCertifications.map((proj, pi) => (
            <div key={pi} className={tpl === 'compact' ? 'text-[13px]' : 'text-sm'}>
              <div className="font-semibold text-[#0B1324] dark:text-white print:text-[#0B1324]">
                {proj.title}{' '}
                <span className="font-normal text-xs text-slate-500 print:text-slate-500">
                  · {proj.context}
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 print:text-slate-700 mt-0.5 leading-snug">
                {proj.impact}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (sectionKey === 'education') {
      return (
        <div className={tpl === 'compact' ? 'space-y-2' : 'space-y-2.5'}>
          {cv.education.map((ed, edi) => (
            <div
              key={edi}
              className={`flex flex-wrap items-baseline justify-between gap-2 ${
                tpl === 'compact' || tpl === 'modern' ? 'text-[13px]' : 'text-sm'
              }`}
            >
              <div>
                <div className="font-semibold text-[#0B1324] dark:text-white print:text-[#0B1324]">
                  {ed.credential}
                </div>
                <div className="text-slate-600 dark:text-slate-400 print:text-slate-600 text-xs">
                  {ed.institution}
                </div>
                {ed.details && (
                  <p className="text-xs text-slate-500 mt-0.5">{ed.details}</p>
                )}
              </div>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {ed.period}
              </span>
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
            AI CV Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Paste rough career notes, arrange your story with AI, switch visual templates live, and
            export cleanly to PDF.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Input Panel */}
        <form
          onSubmit={handleArrange}
          className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-[#0B1324] dark:text-white">
              Your Career Input
            </h2>
            <button
              type="button"
              onClick={handleImportProfile}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Import from Profile
            </button>
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Target Role or Title
            </label>
            <input
              type="text"
              placeholder="e.g. Product Designer, Full-Stack Developer"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Tailor for an Opportunity (optional)
            </label>
            <select
              value={opportunityId}
              onChange={(e) => {
                setOpportunityId(e.target.value);
                const opp = opportunities.find((o) => String(o.id) === e.target.value);
                if (opp && !targetRole) setTargetRole(opp.title);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="">General arrangement</option>
              {opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} — {o.companyOrCircle}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Arrangement Style
              </label>
              <select
                value={arrangementStyle}
                onChange={(e) => setArrangementStyle(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="reverse-chronological">Chronological</option>
                <option value="skills-first">Skills-First</option>
                <option value="executive-impact">Impact-First</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Writing Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="concise">Concise &amp; Action-Led</option>
                <option value="editorial">Creative &amp; Editorial</option>
                <option value="academic">Academic &amp; Research</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Raw Experience, Education &amp; Notes
            </label>
            <textarea
              rows={9}
              required
              placeholder={
                'Paste messy notes, past roles, dates, projects, degrees, or achievements here...\n\nExample:\n- Graphic designer at Studio K (2023-2025): redesigned 12 brand identities, Figma design system\n- BSc Computer Science, University of Lagos (2019-2023)\n- Built community event site with React and PostgreSQL'
              }
              value={rawNotes}
              onChange={(e) => setRawNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={arranging || loadingSaved}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {arranging ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Arranging your CV...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{arranged ? 'Re-Arrange CV with AI' : 'Arrange My CV'}</span>
              </>
            )}
          </button>
        </form>

        {/* Right Formatted CV Preview & Editor */}
        <div className="lg:col-span-7 space-y-4">
          {/* Visual Template Picker — always visible for immediate layout selection */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Visual CV Layout
              </span>
              <span className="text-[11px] text-slate-400">
                Switches live &amp; exports to PDF
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {CV_TEMPLATES.map((tpl) => {
                const Icon = tpl.icon;
                const active = visualTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/8 dark:bg-[#1D4ED8]/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`w-4 h-4 ${
                          active ? 'text-[#1D4ED8]' : 'text-slate-400'
                        }`}
                      />
                      {active && <Check className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                    </div>
                    <div className="font-display font-semibold text-xs text-[#0B1324] dark:text-white mt-2">
                      {tpl.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      {tpl.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {arranged ? (
            <>
              {/* Toolbar */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      editing
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{editing ? 'Done Editing' : 'Edit & Reorder'}</span>
                  </button>
                  {savingEdits && (
                    <span className="text-xs text-slate-400">Saving...</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncToProfile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {syncedProfile ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#059669]" />
                        <span>Synced</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Sync to Profile</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Text'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1324] dark:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Export PDF
                  </button>
                </div>
              </div>

              {/* Printable CV Sheet */}
              <div
                id="cv-printable-sheet"
                className={`bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden ${
                  visualTemplate === 'compact'
                    ? 'p-5 sm:p-7 space-y-4 border-t-4 border-t-[#1D4ED8]'
                    : visualTemplate === 'modern'
                    ? 'p-0'
                    : 'p-6 sm:p-10 space-y-6'
                }`}
              >
                {/* Header for Classic & Compact */}
                {visualTemplate !== 'modern' && (
                  <div
                    className={`${
                      visualTemplate === 'compact'
                        ? 'pb-3.5 border-b border-slate-200 dark:border-slate-800 space-y-1'
                        : 'pb-5 border-b border-slate-200 dark:border-slate-800 space-y-1.5'
                    }`}
                  >
                    {editing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={arranged.fullName}
                          onChange={(e) =>
                            setArranged({ ...arranged, fullName: e.target.value })
                          }
                          onBlur={() => persistArrangedChanges(arranged)}
                          className="w-full font-display text-2xl font-bold px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                        <input
                          type="text"
                          value={arranged.headline}
                          onChange={(e) =>
                            setArranged({ ...arranged, headline: e.target.value })
                          }
                          onBlur={() => persistArrangedChanges(arranged)}
                          className="w-full text-sm font-medium text-[#1D4ED8] px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                        <input
                          type="text"
                          value={arranged.contactLine}
                          onChange={(e) =>
                            setArranged({ ...arranged, contactLine: e.target.value })
                          }
                          onBlur={() => persistArrangedChanges(arranged)}
                          className="w-full text-xs text-slate-500 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>
                    ) : (
                      <div
                        className={
                          visualTemplate === 'compact'
                            ? 'flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1'
                            : 'space-y-1.5'
                        }
                      >
                        <div>
                          <h2
                            className={`font-display font-bold text-[#0B1324] dark:text-white print:text-[#0B1324] tracking-tight ${
                              visualTemplate === 'compact' ? 'text-xl' : 'text-2xl'
                            }`}
                          >
                            {arranged.fullName}
                          </h2>
                          <p className="text-sm font-semibold text-[#1D4ED8]">
                            {arranged.headline}
                          </p>
                        </div>
                        <p
                          className={`text-xs text-slate-500 dark:text-slate-400 print:text-slate-600 ${
                            visualTemplate === 'compact' ? 'font-mono text-[11px] sm:text-right' : ''
                          }`}
                        >
                          {arranged.contactLine}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Modern Two-Column Layout */}
                {visualTemplate === 'modern' ? (
                  <div>
                    <div className="bg-[#0B1324] text-white px-6 sm:px-8 py-6 space-y-1.5">
                      {editing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={arranged.fullName}
                            onChange={(e) =>
                              setArranged({ ...arranged, fullName: e.target.value })
                            }
                            onBlur={() => persistArrangedChanges(arranged)}
                            className="w-full font-display text-2xl font-bold px-2 py-1 rounded border border-slate-700 bg-slate-900/50 text-white"
                          />
                          <input
                            type="text"
                            value={arranged.headline}
                            onChange={(e) =>
                              setArranged({ ...arranged, headline: e.target.value })
                            }
                            onBlur={() => persistArrangedChanges(arranged)}
                            className="w-full text-sm font-medium text-blue-300 px-2 py-1 rounded border border-slate-700 bg-slate-900/50"
                          />
                          <input
                            type="text"
                            value={arranged.contactLine}
                            onChange={(e) =>
                              setArranged({ ...arranged, contactLine: e.target.value })
                            }
                            onBlur={() => persistArrangedChanges(arranged)}
                            className="w-full text-xs text-slate-300 px-2 py-1 rounded border border-slate-700 bg-slate-900/50"
                          />
                        </div>
                      ) : (
                        <>
                          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                            {arranged.fullName}
                          </h2>
                          <p className="text-sm font-semibold text-blue-300">
                            {arranged.headline}
                          </p>
                          <p className="text-xs text-slate-300 pt-1">{arranged.contactLine}</p>
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12">
                      {/* Sidebar Column */}
                      <div className="md:col-span-4 print:col-span-4 bg-slate-50/90 dark:bg-slate-900/60 print:bg-slate-50 border-b md:border-b-0 md:border-r print:border-r border-slate-200 dark:border-slate-800 p-6 space-y-6">
                        {(['skills', 'education'] as const).map((sideKey) => {
                          if (!hasSectionContent(sideKey, arranged)) return null;
                          return (
                            <section key={sideKey} className="space-y-2.5">
                              <h3 className="font-display text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] border-b border-slate-200 dark:border-slate-800 pb-1">
                                {SECTION_LABELS[sideKey]}
                              </h3>
                              {renderSectionBody(sideKey, arranged, 'modern')}
                            </section>
                          );
                        })}
                      </div>

                      {/* Main Story Column */}
                      <div className="md:col-span-8 print:col-span-8 p-6 space-y-6">
                        {arranged.sectionOrder
                          .filter((k) => k !== 'skills' && k !== 'education')
                          .map((sectionKey) => {
                            if (!hasSectionContent(sectionKey, arranged)) return null;
                            const realIdx = arranged.sectionOrder.indexOf(sectionKey);
                            return (
                              <section key={sectionKey} className="space-y-2.5">
                                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    {SECTION_LABELS[sectionKey] || sectionKey}
                                  </h3>
                                  {editing && (
                                    <div className="flex items-center gap-1 print:hidden">
                                      <button
                                        type="button"
                                        onClick={() => moveSection(realIdx, -1)}
                                        disabled={realIdx === 0}
                                        title="Move section up"
                                        className="p-1 text-slate-400 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => moveSection(realIdx, 1)}
                                        disabled={realIdx === arranged.sectionOrder.length - 1}
                                        title="Move section down"
                                        className="p-1 text-slate-400 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                                {renderSectionBody(sectionKey, arranged, 'modern')}
                              </section>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Classic Editorial & Compact Tech Ordered Sections */
                  arranged.sectionOrder.map((sectionKey, idx) => {
                    if (!hasSectionContent(sectionKey, arranged)) return null;

                    return (
                      <section
                        key={sectionKey}
                        className={visualTemplate === 'compact' ? 'space-y-2' : 'space-y-3'}
                      >
                        <div
                          className={`flex items-center justify-between pb-1 ${
                            visualTemplate === 'compact'
                              ? 'border-b border-slate-300 dark:border-slate-700'
                              : 'border-b border-slate-100 dark:border-slate-800 pb-1.5'
                          }`}
                        >
                          <h3
                            className={`font-display text-xs font-bold uppercase tracking-wider ${
                              visualTemplate === 'compact'
                                ? 'text-[#1D4ED8]'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {SECTION_LABELS[sectionKey] || sectionKey}
                          </h3>
                          {editing && (
                            <div className="flex items-center gap-1 print:hidden">
                              <button
                                type="button"
                                onClick={() => moveSection(idx, -1)}
                                disabled={idx === 0}
                                title="Move section up"
                                className="p-1 text-slate-400 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSection(idx, 1)}
                                disabled={idx === arranged.sectionOrder.length - 1}
                                title="Move section down"
                                className="p-1 text-slate-400 hover:text-[#1D4ED8] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {renderSectionBody(sectionKey, arranged, visualTemplate)}
                      </section>
                    );
                  })
                )}
              </div>

              {/* AI Coach Recommendations */}
              {arranged.improvementNotes && arranged.improvementNotes.length > 0 && (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
                  <h3 className="font-display font-bold text-sm text-[#0B1324] dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#059669]" />
                    <span>Next Steps to Strengthen Your CV</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {arranged.improvementNotes.map((note, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
                Your arranged CV preview will appear here
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                Pick a visual layout above, paste your career notes on the left, and click{' '}
                <strong>Arrange My CV</strong> to generate an instant structured resume.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
