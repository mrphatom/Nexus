import { describe, expect, it } from "vitest";
import { isAllowedIntegrationUrl } from "./integrationPolicy";

describe("integration destination policy", () => {
  it("accepts public HTTPS webhook destinations", () => {
    expect(isAllowedIntegrationUrl("https://hooks.example.com/onboarding")).toBe(true);
  });

  it("rejects non-HTTPS and local network destinations", () => {
    expect(isAllowedIntegrationUrl("http://hooks.example.com/onboarding")).toBe(false);
    expect(isAllowedIntegrationUrl("https://localhost:3000/hook")).toBe(false);
    expect(isAllowedIntegrationUrl("https://127.0.0.1/hook")).toBe(false);
  });
});
