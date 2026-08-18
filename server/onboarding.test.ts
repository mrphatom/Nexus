import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { calculateProgress, calculateSectionProgress } from "./onboarding/progress";
import type { TrpcContext } from "./_core/context";

function contextFor(role: "admin" | "user"): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "role-test-user",
      name: "Role Test User",
      email: "role-test@example.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("role-separated onboarding access", () => {
  it("prevents new-hire users from reaching administrative APIs", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    await expect(caller.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("prevents new-hire users from updating the welcome video configuration", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    await expect(
      caller.admin.saveSettings({
        companyName: "Nexus",
        welcomeMessage: "Welcome aboard.",
        logoUrl: null,
        welcomeVideoUrl: "https://www.youtube.com/watch?v=welcome123",
        welcomeVideoTitle: "A note from the team",
        durationDays: 30,
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("prevents administrators from reaching new-hire APIs", async () => {
    const caller = appRouter.createCaller(contextFor("admin"));
    await expect(caller.onboarding.dashboard()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("onboarding progress", () => {
  it("reports clear percentages and handles empty sections", () => {
    expect(calculateProgress(8, 3)).toBe(38);
    expect(calculateSectionProgress(0, 0)).toBe(0);
    expect(calculateProgress(4, 4)).toBe(100);
  });
});
