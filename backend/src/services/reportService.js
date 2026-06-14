const fillerWords = ["um", "uh", "like", "you know", "actually", "basically"];

export function analyzeVocabulary(transcript = []) {
  const combined = transcript.map((t) => t.answer || "").join(" ").toLowerCase();
  const words = combined.match(/\b[a-z']+\b/g) || [];
  const uniqueWords = new Set(words);
  const diversity = words.length ? uniqueWords.size / words.length : 0;

  return `Vocabulary diversity ratio: ${diversity.toFixed(2)} (${uniqueWords.size} unique words over ${words.length} total words).`;
}

export function analyzeFillers(transcript = []) {
  const combined = transcript.map((t) => t.answer || "").join(" ").toLowerCase();

  const fillerCount = fillerWords.reduce((acc, filler) => {
    const regex = new RegExp(`\\b${filler.replace(/ /g, "\\s+")}\\b`, "g");
    const matches = combined.match(regex);
    return acc + (matches?.length || 0);
  }, 0);

  return `Estimated filler word usage: ${fillerCount} occurrences.`;
}
