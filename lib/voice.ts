// Browser speech helpers (Web Speech API). Feature-detected so they are safe in SSR and unsupported browsers.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};

export function getRecognitionCtor(w: any = typeof window === "undefined" ? undefined : window): (new () => Recognition) | null {
  return w?.SpeechRecognition ?? w?.webkitSpeechRecognition ?? null;
}
export function canSpeak(w: any = typeof window === "undefined" ? undefined : window): boolean {
  return !!w?.speechSynthesis && typeof w?.SpeechSynthesisUtterance === "function";
}
/** Prefer Nigerian English; fall back to US English. */
export function pickLang(langs: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages ?? []): string {
  return langs.some((l) => l.toLowerCase() === "en-ng") ? "en-NG" : "en-US";
}
/** Strip citation markers and markdown noise so the answer reads naturally. */
export function speakable(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\[(?:p\.?|page)\s*\d+(?:\s*[,-]\s*\d+)*\]/gi, "")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
export function micErrorMessage(code: string): string {
  if (code === "not-allowed" || code === "service-not-allowed") return "Microphone access is blocked. Allow it in your browser settings, or type your question.";
  if (code === "no-speech") return "I didn’t hear anything. Tap the mic and try again, or type your question.";
  return "Voice input didn’t work. You can type your question instead.";
}
