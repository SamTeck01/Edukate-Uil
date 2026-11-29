import { describe, expect, it } from "vitest";
import { canSpeak, getRecognitionCtor, micErrorMessage, pickLang, speakable } from "@/lib/voice";

describe("voice helpers", () => {
  it("detects support", () => {
    expect(getRecognitionCtor({})).toBeNull();
    const C = class {};
    expect(getRecognitionCtor({ webkitSpeechRecognition: C })).toBe(C);
    expect(canSpeak({})).toBe(false);
    expect(canSpeak({ speechSynthesis: {}, SpeechSynthesisUtterance: function () {} })).toBe(true);
  });
  it("prefers en-NG, falls back to en-US", () => {
    expect(pickLang(["fr", "en-NG"])).toBe("en-NG");
    expect(pickLang(["en-GB"])).toBe("en-US");
    expect(pickLang([])).toBe("en-US");
  });
  it("cleans text for speech", () => {
    expect(speakable("Force is **mass x acceleration** [p. 3].\n\nSee [page 4, 5].")).toBe("Force is mass x acceleration . See .");
  });
  it("explains denied mic", () => {
    expect(micErrorMessage("not-allowed")).toMatch(/blocked/);
  });
});
