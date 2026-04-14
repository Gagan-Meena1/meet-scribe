import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface MeetSummary {
  overview: string;
  keyPoints: string[];
  actionItems: { task: string; owner: string | null; deadline: string | null }[];
  decisions: string[];
  sentiment: "positive" | "neutral" | "negative";
  wordCount: number;
}

const SUMMARY_PROMPT = `You are an expert meeting analyst. Analyze the following meeting transcript and provide a structured summary in valid JSON format only (no markdown, no code blocks).

Return exactly this JSON structure:
{
  "overview": "2-3 sentence executive summary of the meeting",
  "keyPoints": ["point 1", "point 2", "point 3"],
  "actionItems": [
    { "task": "description", "owner": "person name or null", "deadline": "date string or null" }
  ],
  "decisions": ["decision 1", "decision 2"],
  "sentiment": "positive | neutral | negative",
  "wordCount": <number of words in transcript>
}

TRANSCRIPT:
`;

export async function generateMeetingSummary(
  transcript: string
): Promise<MeetSummary> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

  const result = await model.generateContent(SUMMARY_PROMPT + transcript);
  const text = result.response.text().trim();

  // Strip any accidental markdown fences
  const clean = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(clean) as MeetSummary;
  parsed.wordCount = transcript.split(/\s+/).filter(Boolean).length;
  return parsed;
}

export async function generateQuickInsight(text: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
  const result = await model.generateContent(
    `In one sentence, what is the most important thing discussed here?\n\n${text}`
  );
  return result.response.text().trim();
}