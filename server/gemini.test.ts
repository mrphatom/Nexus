import { describe, expect, it } from "vitest";

const geminiKey = process.env.GEMINI_API_KEY;
const geminiIt = geminiKey ? it : it.skip;

describe("Gemini configuration", () => {
  geminiIt("authenticates a lightweight model lookup with the configured server-side key", async () => {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash", {
      headers: { "x-goog-api-key": geminiKey! },
    });

    expect(response.ok).toBe(true);
  });
});
