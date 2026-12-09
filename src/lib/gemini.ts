import { GoogleGenAI, Type } from '@google/genai';
import { ArrangedCvData } from '../db/schema.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use AI CV Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ArrangeCvInput {
  fullName: string;
  email: string;
  location: string;
  profession: string;
  website: string;
  targetRole: string;
  arrangementStyle: 'reverse-chronological' | 'skills-first' | 'executive-impact';
  tone: 'concise' | 'editorial' | 'academic';
  rawNotes: string;
  opportunityContext?: string;
}

export async function arrangeCvWithGemini(input: ArrangeCvInput): Promise<ArrangedCvData> {
  const ai = getGeminiClient();

  const styleGuide =
    input.arrangementStyle === 'skills-first'
      ? 'Place Core Skills & Capabilities right after the summary, followed by Projects/Certifications, Experience, and Education.'
      : input.arrangementStyle === 'executive-impact'
      ? 'Lead with an impact-focused Professional Summary, followed by Experience highlights sorted by impact, Core Skills, Projects, and Education.'
      : 'Use a clean Reverse-Chronological structure: Professional Summary, Experience (most recent first), Core Skills, Projects/Certifications, and Education.';

  const toneGuide =
    input.tone === 'editorial'
      ? 'Use confident, clear, creative-studio editorial phrasing without clichés.'
      : input.tone === 'academic'
      ? 'Use formal, rigorous academic and research-oriented phrasing.'
      : 'Use crisp, measurable, action-verb-led bullet points optimized for quick recruiter scanning.';

  const prompt = [
    `Arrange and polish the following candidate information into a structured, ATS-friendly CV.`,
    `IMPORTANT RULES:`,
    `- Never invent jobs, degrees, dates, companies, or fake metrics that are not supported by the user's input.`,
    `- Cleanly organize messy or unstructured notes into clear sections and strong action-oriented bullet points.`,
    `- ${styleGuide}`,
    `- ${toneGuide}`,
    input.targetRole ? `- Target role: ${input.targetRole}` : '',
    input.opportunityContext ? `- Target opportunity context: ${input.opportunityContext}` : '',
    ``,
    `Candidate Profile:`,
    `- Name: ${input.fullName}`,
    `- Email: ${input.email}`,
    `- Location: ${input.location || 'Not specified'}`,
    `- Current Profession: ${input.profession || 'Not specified'}`,
    `- Website/Portfolio: ${input.website || 'Not specified'}`,
    ``,
    `Raw Experience, Skills, Education & Career Notes:`,
    input.rawNotes,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an expert career coach and CV editor inside Careerfold. Return clean, accurate, well-arranged JSON matching the schema without inventing fabricated credentials.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fullName: { type: Type.STRING, description: 'Candidate full name' },
          headline: { type: Type.STRING, description: 'Concise professional headline tailored to target role' },
          contactLine: { type: Type.STRING, description: 'Single-line contact info separated by middots' },
          professionalSummary: { type: Type.STRING, description: '2 to 3 crisp summary sentences' },
          sectionOrder: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Recommended ordered section keys from: summary, skills, experience, projects, education',
          },
          coreSkills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          experience: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                organization: { type: Type.STRING },
                period: { type: Type.STRING },
                location: { type: Type.STRING },
                highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          education: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                credential: { type: Type.STRING },
                institution: { type: Type.STRING },
                period: { type: Type.STRING },
                details: { type: Type.STRING },
              },
            },
          },
          projectsOrCertifications: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                context: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
            },
          },
          improvementNotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 concrete suggestions to make this CV stronger',
          },
        },
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty CV arrangement response.');
  }

  const parsed = JSON.parse(text) as ArrangedCvData;
  return {
    fullName: parsed.fullName || input.fullName,
    headline: parsed.headline || input.targetRole || input.profession || 'Careerfold Member',
    contactLine:
      parsed.contactLine ||
      [input.email, input.location, input.website].filter(Boolean).join(' · '),
    professionalSummary: parsed.professionalSummary || '',
    sectionOrder:
      Array.isArray(parsed.sectionOrder) && parsed.sectionOrder.length > 0
        ? parsed.sectionOrder
        : ['summary', 'experience', 'skills', 'projects', 'education'],
    coreSkills: Array.isArray(parsed.coreSkills) ? parsed.coreSkills : [],
    experience: Array.isArray(parsed.experience) ? parsed.experience : [],
    education: Array.isArray(parsed.education) ? parsed.education : [],
    projectsOrCertifications: Array.isArray(parsed.projectsOrCertifications)
      ? parsed.projectsOrCertifications
      : [],
    improvementNotes: Array.isArray(parsed.improvementNotes) ? parsed.improvementNotes : [],
  };
}
