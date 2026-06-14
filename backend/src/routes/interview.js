import { Router } from "express";
import multer from "multer";
import pdfParse from "pdf-parse";
import { v4 as uuidv4 } from "uuid";
import {
  generateFinalFeedback,
  generateQuestion,
  inferAnswerQuality,
} from "../services/aiService.js";
import { analyzeFillers, analyzeVocabulary } from "../services/reportService.js";
import { generateInterviewPdf } from "../utils/pdfGenerator.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// In-memory interview store for MVP.
const sessions = new Map();
const MAX_QUESTIONS = 8;

async function extractTextFromFile(file) {
  if (!file) return "";
  if (file.mimetype.includes("pdf")) {
    const data = await pdfParse(file.buffer);
    return data.text || "";
  }
  return file.buffer.toString("utf-8");
}

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const text = await extractTextFromFile(req.file);
    return res.json({ text });
  } catch (error) {
    return res.status(400).json({ message: "Failed to parse uploaded file", error: error.message });
  }
});

router.post("/session", async (req, res) => {
  try {
    const { domain, resumeText, jobDescription } = req.body;
    const sessionId = uuidv4();

    const first = await generateQuestion({
      domain,
      resumeText,
      jobDescription,
      questionIndex: 1,
      transcript: [],
      answerQuality: "average",
    });

    sessions.set(sessionId, {
      sessionId,
      domain,
      resumeText,
      jobDescription,
      transcript: [],
      currentQuestion: first.question,
      currentDifficulty: first.difficulty,
      isActive: true,
      terminatedReason: null,
      finalReport: null,
      startedAt: new Date().toISOString(),
    });

    return res.json({
      sessionId,
      question: first.question,
      difficulty: first.difficulty,
      focusArea: first.focusArea,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create session", error: error.message });
  }
});

router.post("/answer", async (req, res) => {
  try {
    const { sessionId, answer } = req.body;
    const session = sessions.get(sessionId);

    if (!session || !session.isActive) {
      return res.status(404).json({ message: "Session not found or inactive" });
    }

    session.transcript.push({
      question: session.currentQuestion,
      answer,
      difficulty: session.currentDifficulty,
      timestamp: new Date().toISOString(),
    });

    const answeredCount = session.transcript.length;
    if (answeredCount >= MAX_QUESTIONS) {
      session.isActive = false;
      const report = await generateFinalFeedback({
        domain: session.domain,
        transcript: session.transcript,
      });

      // Blend lightweight local analysis with LLM feedback.
      report.vocabularyAnalysis = analyzeVocabulary(session.transcript);
      report.fillerWordAnalysis = analyzeFillers(session.transcript);

      session.finalReport = report;
      return res.json({ done: true, report });
    }

    const answerQuality = inferAnswerQuality(answer);
    const next = await generateQuestion({
      domain: session.domain,
      resumeText: session.resumeText,
      jobDescription: session.jobDescription,
      questionIndex: answeredCount + 1,
      transcript: session.transcript,
      answerQuality,
    });

    session.currentQuestion = next.question;
    session.currentDifficulty = next.difficulty;

    return res.json({
      done: false,
      question: next.question,
      difficulty: next.difficulty,
      focusArea: next.focusArea,
      followUpReason: next.followUpReason,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to process answer", error: error.message });
  }
});

router.post("/terminate", async (req, res) => {
  try {
    const { sessionId, reason } = req.body;
    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    session.isActive = false;
    session.terminatedReason = reason || "Manual termination";

    if (!session.finalReport) {
      const report = await generateFinalFeedback({
        domain: session.domain,
        transcript: session.transcript,
      });
      report.vocabularyAnalysis = analyzeVocabulary(session.transcript);
      report.fillerWordAnalysis = analyzeFillers(session.transcript);
      session.finalReport = report;
    }

    return res.json({ done: true, reason: session.terminatedReason, report: session.finalReport });
  } catch (error) {
    return res.status(500).json({ message: "Failed to terminate session", error: error.message });
  }
});

router.get("/report/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const session = sessions.get(sessionId);

  if (!session || !session.finalReport) {
    return res.status(404).json({ message: "Report not available" });
  }

  return res.json({
    sessionId: session.sessionId,
    domain: session.domain,
    terminatedReason: session.terminatedReason,
    transcript: session.transcript,
    report: session.finalReport,
  });
});

router.get("/report/:sessionId/pdf", (req, res) => {
  const { sessionId } = req.params;
  const session = sessions.get(sessionId);

  if (!session || !session.finalReport) {
    return res.status(404).json({ message: "Report not available" });
  }

  return generateInterviewPdf(res, {
    sessionId,
    domain: session.domain,
    transcript: session.transcript,
    report: session.finalReport,
  });
});

export default router;
