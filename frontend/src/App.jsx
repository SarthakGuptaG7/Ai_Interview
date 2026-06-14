import { useState } from "react";
import { createSession } from "./api";
import AuthPage from "./components/AuthPage";
import SetupForm from "./components/SetupForm";
import InterviewRoom from "./components/InterviewRoom";
import ReportView from "./components/ReportView";

export default function App() {
  const [auth, setAuth] = useState(() => {
    const cached = localStorage.getItem("interview-auth");
    return cached ? JSON.parse(cached) : null;
  });
  const [stage, setStage] = useState(() => (localStorage.getItem("interview-auth") ? "setup" : "auth"));
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleAuthSuccess(data) {
    const authData = { token: data.token, user: data.user };
    setAuth(authData);
    localStorage.setItem("interview-auth", JSON.stringify(authData));
    setStage("setup");
  }

  function handleLogout() {
    localStorage.removeItem("interview-auth");
    setAuth(null);
    setSession(null);
    setResult(null);
    setError("");
    setStage("auth");
  }

  async function handleStart(payload) {
    setLoading(true);
    setError("");

    try {
      const data = await createSession(payload);
      setSession({
        sessionId: data.sessionId,
        question: data.question,
        difficulty: data.difficulty,
        transcript: [],
      });
      setStage("interview");
    } catch (startError) {
      setError(startError.message);
    } finally {
      setLoading(false);
    }
  }

  function handleComplete(finalResult) {
    setResult(finalResult);
    setStage("report");
  }

  function handleRestart() {
    setSession(null);
    setResult(null);
    setError("");
    setStage("setup");
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900 px-4 py-8 text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6">
        <div className="flex w-full items-center justify-between">
          <h1 className="text-3xl font-bold">AI Mock Interview Platform</h1>
          {auth ? (
            <div className="flex items-center gap-3">
              <p className="hidden text-sm text-slate-300 md:block">{auth.user?.email}</p>
              <button
                onClick={handleLogout}
                className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
              >
                Logout
              </button>
            </div>
          ) : null}
        </div>

        {stage === "auth" ? <AuthPage onAuthSuccess={handleAuthSuccess} /> : null}
        {stage === "setup" ? <SetupForm onStart={handleStart} loading={loading} /> : null}
        {stage === "interview" && session ? <InterviewRoom session={session} onComplete={handleComplete} /> : null}
        {stage === "report" && result ? <ReportView result={result} onRestart={handleRestart} /> : null}

        {error ? <p className="text-rose-300">{error}</p> : null}
      </div>
    </main>
  );
}
