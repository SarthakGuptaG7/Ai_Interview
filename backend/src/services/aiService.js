import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

function getLlm() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;

  return new ChatGoogleGenerativeAI({
    model: "gemini-1.5-flash",
    apiKey,
    temperature: 0.4,
  });
}

const questionPrompt = ChatPromptTemplate.fromTemplate(`
You are a realistic senior technical interviewer.

Rules:
1) Ask exactly one question.
2) Use candidate context to ask role-relevant questions.
3) Ask cross questions based on previous answer quality.
4) Dynamically adjust difficulty (easy/medium/hard) based on confidence and correctness.
5) Keep question concise and interview-like.
6) Return strict JSON only.

Candidate interview domain: {domain}
Resume text: {resumeText}
Job description: {jobDescription}
Current round index: {questionIndex}
Previous transcript JSON: {transcript}
Previous answer quality signal: {answerQuality}

Return JSON schema:
{{
  "question": "string",
  "difficulty": "easy|medium|hard",
  "focusArea": "string",
  "followUpReason": "string"
}}
`);

const feedbackPrompt = ChatPromptTemplate.fromTemplate(`
You are an expert interview evaluator.
Analyze this interview transcript and generate a detailed report.
Return strict JSON only with this schema:
{{
  "technicalScore": number,
  "communicationScore": number,
  "confidenceScore": number,
  "vocabularyAnalysis": "string",
  "fillerWordAnalysis": "string",
  "strongTopics": ["string"],
  "weakTopics": ["string"],
  "urgentTopicsToImprove": ["string"],
  "overallFeedback": "string"
}}

Scoring rubric:
- technicalScore: 0-10
- communicationScore: 0-10
- confidenceScore: 0-10

Interview domain: {domain}
Transcript JSON: {transcript}
`);

function safeJsonParse(text, fallback) {
  try {
    const cleaned = text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

export async function generateQuestion({
  domain,
  resumeText,
  jobDescription,
  questionIndex,
  transcript,
  answerQuality,
}) {
  const llm = getLlm();
  if (!llm) {
    return {
      question: "Can you walk me through a recent technical project you worked on?",
      difficulty: "medium",
      focusArea: domain || "general",
      followUpReason: "fallback-no-api-key",
    };
  }

  const chain = questionPrompt.pipe(llm);
  const response = await chain.invoke({
    domain,
    resumeText,
    jobDescription,
    questionIndex: String(questionIndex),
    transcript: JSON.stringify(transcript),
    answerQuality,
  });

  return safeJsonParse(response.content, {
    question: "Can you walk me through a recent technical project you worked on?",
    difficulty: "medium",
    focusArea: domain || "general",
    followUpReason: "fallback",
  });
}

export async function generateFinalFeedback({ domain, transcript }) {
  const llm = getLlm();
  if (!llm) {
    return {
      technicalScore: 5,
      communicationScore: 5,
      confidenceScore: 5,
      vocabularyAnalysis: "Gemini API key missing; generated baseline feedback.",
      fillerWordAnalysis: "Gemini API key missing; generated baseline feedback.",
      strongTopics: ["Problem solving"],
      weakTopics: ["Depth of explanation"],
      urgentTopicsToImprove: ["Core concepts", "System design", "Communication clarity"],
      overallFeedback: "Set GEMINI_API_KEY (or GOOGLE_API_KEY) for AI-generated deep feedback.",
    };
  }

  const chain = feedbackPrompt.pipe(llm);
  const response = await chain.invoke({
    domain,
    transcript: JSON.stringify(transcript),
  });

  return safeJsonParse(response.content, {
    technicalScore: 5,
    communicationScore: 5,
    confidenceScore: 5,
    vocabularyAnalysis: "Insufficient data for full analysis.",
    fillerWordAnalysis: "Insufficient data for filler word analysis.",
    strongTopics: ["Problem solving"],
    weakTopics: ["Depth of explanation"],
    urgentTopicsToImprove: ["Core concepts", "System design", "Communication clarity"],
    overallFeedback: "Interview ended with limited transcript data.",
  });
}

export function inferAnswerQuality(answer = "") {
  const lengthScore = answer.trim().split(/\s+/).length;
  if (lengthScore < 8) return "weak";
  if (lengthScore < 30) return "average";
  return "strong";
}
