import PDFDocument from "pdfkit";

export function generateInterviewPdf(res, payload) {
  const { sessionId, domain, transcript, report } = payload;

  const doc = new PDFDocument({ margin: 40 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=interview-report-${sessionId}.pdf`
  );

  doc.pipe(res);

  doc.fontSize(20).text("AI Mock Interview Report", { underline: true });
  doc.moveDown();
  doc.fontSize(12).text(`Session ID: ${sessionId}`);
  doc.text(`Domain: ${domain}`);
  doc.moveDown();

  doc.fontSize(16).text("Scores");
  doc.fontSize(12).text(`Technical Score: ${report.technicalScore}/10`);
  doc.text(`Communication Score: ${report.communicationScore}/10`);
  doc.text(`Confidence Score: ${report.confidenceScore}/10`);
  doc.moveDown();

  doc.fontSize(16).text("Feedback");
  doc.fontSize(12).text(`Overall Feedback: ${report.overallFeedback}`);
  doc.text(`Vocabulary Analysis: ${report.vocabularyAnalysis}`);
  doc.text(`Filler Word Analysis: ${report.fillerWordAnalysis}`);
  doc.moveDown();

  doc.fontSize(12).text(`Strong Topics: ${(report.strongTopics || []).join(", ")}`);
  doc.text(`Weak Topics: ${(report.weakTopics || []).join(", ")}`);
  doc.text(
    `Urgent Topics to Improve: ${(report.urgentTopicsToImprove || []).join(", ")}`
  );
  doc.moveDown();

  doc.fontSize(16).text("Transcript");
  transcript.forEach((item, index) => {
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Q${index + 1}: ${item.question}`, { continued: false });
    doc.fontSize(12).text(`A${index + 1}: ${item.answer || "No answer recorded"}`);
    doc.fontSize(10).fillColor("gray").text(`Difficulty: ${item.difficulty || "n/a"}`);
    doc.fillColor("black");
  });

  doc.end();
}
