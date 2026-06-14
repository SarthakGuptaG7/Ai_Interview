import { useEffect, useRef, useState } from "react";
import { submitAnswer, terminateSession } from "../api";

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function InterviewRoom({ session, onComplete }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);

  const [answerText, setAnswerText] = useState("");
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function initializeMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!mounted) return;

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // End interview immediately if user turns off cam/mic while active.
        const tracks = [...stream.getVideoTracks(), ...stream.getAudioTracks()];
        tracks.forEach((track) => {
          track.onended = () => forceTerminate("Camera or microphone was turned off.");
          track.onmute = () => forceTerminate("Camera or microphone muted during interview.");
        });
      } catch {
        setError("Camera and microphone permissions are mandatory.");
        forceTerminate("Permissions denied for camera or microphone.");
      }
    }

    initializeMedia();

    const visibilityHandler = () => {
      if (document.hidden) {
        forceTerminate("Tab switch detected.");
      }
    };

    document.addEventListener("visibilitychange", visibilityHandler);

    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", visibilityHandler);
      stopRecognition();
      stopMedia();
    };
  }, []);

  function stopMedia() {
    if (!streamRef.current) return;
    streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function startRecognition() {
    if (!SpeechRecognition) {
      setError("SpeechRecognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ");
      setAnswerText(transcript);
    };

    recognition.onerror = () => {
      setError("Speech recognition failed. You can type answer manually.");
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  }

  function stopRecognition() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setListening(false);
  }

  async function forceTerminate(reason) {
    if (!session?.sessionId) return;
    try {
      const result = await terminateSession({ sessionId: session.sessionId, reason });
      onComplete({
        sessionId: session.sessionId,
        transcript: session.transcript,
        report: result.report,
        terminatedReason: reason,
      });
    } catch {
      onComplete({
        sessionId: session.sessionId,
        transcript: session.transcript,
        report: null,
        terminatedReason: reason,
      });
    }
  }

  async function handleSubmitAnswer() {
    if (!answerText.trim()) return;
    setSubmitting(true);
    setError("");

    try {
      const answer = answerText.trim();
      const res = await submitAnswer({ sessionId: session.sessionId, answer });

      session.transcript.push({
        question: session.question,
        answer,
        difficulty: session.difficulty,
      });

      if (res.done) {
        stopRecognition();
        stopMedia();
        onComplete({
          sessionId: session.sessionId,
          transcript: session.transcript,
          report: res.report,
          terminatedReason: null,
        });
      } else {
        session.question = res.question;
        session.difficulty = res.difficulty;
        setAnswerText("");
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid w-full max-w-6xl gap-6 md:grid-cols-2">
      <div className="space-y-4 rounded-2xl bg-slate-900/80 p-5">
        <h3 className="text-lg font-semibold text-white">Live Monitoring</h3>
        <video ref={videoRef} autoPlay muted playsInline className="w-full rounded-xl border border-slate-700" />
        <p className="text-sm text-slate-300">
          Camera + microphone + active tab are strictly required. Any violation auto-terminates the interview.
        </p>
      </div>

      <div className="space-y-4 rounded-2xl bg-slate-900/80 p-5">
        <p className="text-xs uppercase tracking-wide text-cyan-300">Difficulty: {session.difficulty}</p>
        <h3 className="text-xl font-semibold text-white">{session.question}</h3>

        <textarea
          value={answerText}
          onChange={(event) => setAnswerText(event.target.value)}
          rows={8}
          placeholder="Speak or type your answer..."
          className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
        />

        <div className="flex flex-wrap gap-3">
          <button
            onClick={listening ? stopRecognition : startRecognition}
            className="rounded-lg bg-violet-500 px-4 py-2 font-medium text-white hover:bg-violet-400"
          >
            {listening ? "Stop Listening" : "Start Voice Capture"}
          </button>

          <button
            onClick={handleSubmitAnswer}
            disabled={submitting}
            className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Answer"}
          </button>

          <button
            onClick={() => forceTerminate("Interview ended manually by user.")}
            className="rounded-lg bg-rose-500 px-4 py-2 font-medium text-white hover:bg-rose-400"
          >
            End Interview
          </button>
        </div>

        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      </div>
    </div>
  );
}
