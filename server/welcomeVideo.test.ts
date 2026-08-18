import { describe, expect, it } from "vitest";
import { getWelcomeVideoPresentation } from "../shared/welcomeVideo";

describe("getWelcomeVideoPresentation", () => {
  it("converts a YouTube watch URL into an embeddable presentation", () => {
    expect(getWelcomeVideoPresentation("https://www.youtube.com/watch?v=welcome123")).toEqual({
      kind: "embed",
      src: "https://www.youtube-nocookie.com/embed/welcome123",
    });
  });

  it("keeps a direct video URL as a native media source", () => {
    expect(getWelcomeVideoPresentation("https://cdn.example.com/welcome.mp4")).toEqual({
      kind: "native",
      src: "https://cdn.example.com/welcome.mp4",
    });
  });

  it("returns null for an invalid or unsupported video URL", () => {
    expect(getWelcomeVideoPresentation("not-a-url")).toBeNull();
    expect(getWelcomeVideoPresentation("https://player.example.com/welcome")).toBeNull();
  });
});
