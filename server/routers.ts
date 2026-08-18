import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import {
  createSection,
  createTask,
  deleteSection,
  deleteTask,
  getAdminOverview,
  getEmployeeDashboard,
  getOrganizationOnboardingContent,
  reorderSections,
  setTaskCompletion,
  updateOnboardingSettings,
  updateSection,
  updateTask,
} from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { enterpriseRouter } from "./enterprise/router";
import { getOrganizationContext } from "./enterprise/documents";

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Administrator access is required." });
  }
  return next({ ctx });
});

const employeeProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "user") {
    throw new TRPCError({ code: "FORBIDDEN", message: "New-hire access is required." });
  }
  return next({ ctx });
});

const sectionInput = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(4000),
  linkLabel: z.string().trim().max(120).nullable().default(null),
  linkUrl: z.string().trim().url().max(2048).nullable().default(null),
});

export const appRouter = router({
  system: systemRouter,
  enterprise: enterpriseRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  onboarding: router({
    organizationContent: protectedProcedure.query(async ({ ctx }) => {
      const organization = await getOrganizationContext(ctx.user);
      return getOrganizationOnboardingContent(organization.organizationId);
    }),
    dashboard: employeeProcedure.query(async ({ ctx }) => {
      const organization = await getOrganizationContext(ctx.user);
      return getEmployeeDashboard(ctx.user.id, organization.organizationId);
    }),
    setTaskCompletion: employeeProcedure
      .input(z.object({ taskId: z.number().int().positive(), complete: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return setTaskCompletion(ctx.user.id, input.taskId, input.complete, organization.organizationId);
      }),
  }),
  admin: router({
    overview: adminProcedure.query(async ({ ctx }) => {
      const organization = await getOrganizationContext(ctx.user);
      return getAdminOverview(organization.organizationId);
    }),
    saveSettings: adminProcedure
      .input(
        z.object({
          companyName: z.string().trim().min(1).max(120),
          welcomeMessage: z.string().trim().min(1).max(4000),
          logoUrl: z.string().trim().url().max(2048).nullable(),
          welcomeVideoUrl: z.string().trim().url().max(2048).nullable(),
          welcomeVideoTitle: z.string().trim().min(1).max(160).nullable(),
          durationDays: z.number().int().min(1).max(365),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return updateOnboardingSettings(input, organization.organizationId);
      }),
    createSection: adminProcedure.input(sectionInput).mutation(async ({ ctx, input }) => {
      const organization = await getOrganizationContext(ctx.user);
      return createSection(input, organization.organizationId);
    }),
    updateSection: adminProcedure
      .input(z.object({ id: z.number().int().positive(), ...sectionInput.shape }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...values } = input;
        const organization = await getOrganizationContext(ctx.user);
        return updateSection(id, values, organization.organizationId);
      }),
    deleteSection: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return deleteSection(input.id, organization.organizationId);
      }),
    reorderSections: adminProcedure
      .input(z.object({ sectionIds: z.array(z.number().int().positive()) }))
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return reorderSections(input.sectionIds, organization.organizationId);
      }),
    createTask: adminProcedure
      .input(
        z.object({
          sectionId: z.number().int().positive(),
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().max(4000).nullable(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return createTask(input, organization.organizationId);
      }),
    updateTask: adminProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().max(4000).nullable(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...values } = input;
        const organization = await getOrganizationContext(ctx.user);
        return updateTask(id, values, organization.organizationId);
      }),
    deleteTask: adminProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const organization = await getOrganizationContext(ctx.user);
        return deleteTask(input.id, organization.organizationId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
