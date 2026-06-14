import { useState } from "react";
import { uploadTextFile } from "../api";

export default function SetupForm({ onStart, loading }) {
  const [domain, setDomain] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [status, setStatus] = useState("");

  async function handleUpload(file, setter, label) {
    if (!file) return;
    setStatus(`Uploading ${label}...`);
    try {
      const data = await uploadTextFile(file);
      setter(data.text || "");
      setStatus(`${label} uploaded successfully.`);
    } catch (error) {
      setStatus(`Failed to upload ${label}: ${error.message}`);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    onStart({ domain, resumeText, jobDescription });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-3xl space-y-6 rounded-2xl bg-slate-900/80 p-6 shadow-xl"
    >
      <h2 className="text-2xl font-semibold text-white">Interview Setup</h2>

      <div>
        <label className="mb-2 block text-sm text-slate-300">Interview Domain</label>
        <input
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          required
          placeholder="e.g. Backend Node.js, React, DevOps"
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-300">Upload Resume (PDF)</label>
        <input
          type="file"
          accept=".pdf"
          onChange={(event) => handleUpload(event.target.files?.[0], setResumeText, "Resume")}
          className="w-full text-slate-300"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-300">Upload Job Description (PDF/TXT)</label>
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={(event) => handleUpload(event.target.files?.[0], setJobDescription, "Job Description")}
          className="w-full text-slate-300"
        />
      </div>

      {status ? <p className="text-sm text-cyan-300">{status}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-cyan-500 px-5 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
      >
        {loading ? "Starting..." : "Start Interview"}
      </button>
    </form>
  );
}
