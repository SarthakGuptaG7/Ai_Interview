import { useEffect, useMemo, useState } from "react";
import { login, signup, signupWithGoogle } from "../api";

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const googleClientId = useMemo(() => import.meta.env.VITE_GOOGLE_CLIENT_ID || "", []);

  useEffect(() => {
    if (!googleClientId || !window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        try {
          const data = await signupWithGoogle(response.credential);
          onAuthSuccess(data);
        } catch (googleError) {
          setError(googleError.message);
        }
      },
    });

    window.google.accounts.id.renderButton(document.getElementById("google-signin"), {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "signup_with",
      width: 280,
    });
  }, [googleClientId, onAuthSuccess]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = { email, password };
      const data =
        mode === "signup"
          ? await signup({ ...payload, fullName })
          : await login(payload);
      onAuthSuccess(data);
    } catch (authError) {
      setError(authError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-5xl rounded-2xl bg-slate-900/80 p-6 shadow-xl md:p-10">
      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-3xl font-bold text-white">AI Mock Interview Platform</h2>
          <p className="text-slate-300">
            Practice realistic interviews with camera and mic proctoring, adaptive questioning, and
            detailed feedback reports.
          </p>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>One question at a time with dynamic difficulty</li>
            <li>Cross-questioning based on your answers</li>
            <li>Final scores, transcript, and downloadable PDF report</li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-700 bg-slate-950 p-5">
          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setMode("login")}
              className={`rounded-md px-3 py-2 text-sm ${
                mode === "login" ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              Existing Account
            </button>
            <button
              onClick={() => setMode("signup")}
              className={`rounded-md px-3 py-2 text-sm ${
                mode === "signup" ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" ? (
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Full name"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            ) : null}
            <input
              value={email}
              type="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
            />
            <input
              value={password}
              type="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
            >
              {loading ? "Please wait..." : mode === "signup" ? "Create Account" : "Login"}
            </button>
          </form>

          <div className="my-4 h-px bg-slate-700" />
          <p className="mb-2 text-sm text-slate-300">Or continue with Google</p>
          {googleClientId ? (
            <div id="google-signin" />
          ) : (
            <p className="text-xs text-amber-300">Set VITE_GOOGLE_CLIENT_ID to enable Google signup.</p>
          )}

          {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
        </section>
      </div>
    </div>
  );
}
