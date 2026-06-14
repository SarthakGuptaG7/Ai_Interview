import { reportPdfUrl } from "../api";

export default function ReportView({ result, onRestart }) {
  const { sessionId, transcript = [], report, terminatedReason } = result;

  return (
    <div className="w-full max-w-4xl space-y-6 rounded-2xl bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold text-white">Interview Report</h2>
        <div className="flex gap-3">
          <a
            href={reportPdfUrl(sessionId)}
            className="rounded-lg bg-emerald-500 px-4 py-2 font-medium text-slate-950 hover:bg-emerald-400"
          >
            Download PDF
          </a>
          <button
            onClick={onRestart}
            className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400"
          >
            Start New Interview
          </button>
        </div>
      </div>

      {terminatedReason ? (
        <p className="rounded-lg bg-rose-900/40 p-3 text-rose-200">Interview terminated: {terminatedReason}</p>
      ) : null}

      {report ? (
        <div className="grid gap-3 md:grid-cols-3">
          <ScoreCard label="Technical" value={report.technicalScore} />
          <ScoreCard label="Communication" value={report.communicationScore} />
          <ScoreCard label="Confidence" value={report.confidenceScore} />
        </div>
      ) : (
        <p className="text-slate-300">No report generated.</p>
      )}

      {report ? (
        <div className="space-y-3 text-slate-200">
          <p><strong>Vocabulary Analysis:</strong> {report.vocabularyAnalysis}</p>
          <p><strong>Filler Word Analysis:</strong> {report.fillerWordAnalysis}</p>
          <p><strong>Strong Topics:</strong> {(report.strongTopics || []).join(", ")}</p>
          <p><strong>Weak Topics:</strong> {(report.weakTopics || []).join(", ")}</p>
          <p><strong>3 Urgent Topics to Improve:</strong> {(report.urgentTopicsToImprove || []).join(", ")}</p>
          <p><strong>Overall Feedback:</strong> {report.overallFeedback}</p>
        </div>
      ) : null}

      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-white">Full Transcript</h3>
        {transcript.map((item, index) => (
          <div key={`${index}-${item.question.slice(0, 10)}`} className="rounded-lg border border-slate-700 p-4">
            <p className="text-cyan-300">Q{index + 1}: {item.question}</p>
            <p className="mt-2 text-slate-200">A{index + 1}: {item.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScoreCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 text-center">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="text-3xl font-bold text-white">{value}/10</p>
    </div>
  );
}
