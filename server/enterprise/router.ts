import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { acknowledgeDocument, createOrganization, getOrganizationContext, listOrganizationDocuments, listUserOrganizations, registerDocument, setActiveOrganization } from "./documents";
import { canManageOrganization } from "./tenantPolicy";
import { completeLearningModule, createLearningCheck, createLearningModule, createNotificationRule, generateOnboardingDraft, getAnalyticsOverview, getDepartmentCompletionReport, listIntegrationConfigs, listLearningModules, listNotificationRules, saveIntegrationConfig } from "./operations";

const organizationProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const organization = await getOrganizationContext(ctx.user);
  return next({ ctx: { ...ctx, organization } });
});

const organizationAdminProcedure = organizationProcedure.use(({ ctx, next }) => {
  if (!canManageOrganization(ctx.organization)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Organization administrator access is required." });
  }
  return next({ ctx });
});

export const enterpriseRouter = router({
  context: organizationProcedure.query(({ ctx }) => ctx.organization),
  organizations: router({
    list: protectedProcedure.query(({ ctx }) => listUserOrganizations(ctx.user.id)),
    create: protectedProcedure
      .input(z.object({ name: z.string().trim().min(1).max(120) }))
      .mutation(({ ctx, input }) => createOrganization(ctx.user, input.name)),
    setActive: protectedProcedure
      .input(z.object({ organizationId: z.number().int().positive() }))
      .mutation(({ ctx, input }) => setActiveOrganization(ctx.user.id, input.organizationId)),
  }),
  documents: router({
    list: organizationProcedure.query(({ ctx }) => listOrganizationDocuments(ctx.organization, ctx.user.id)),
    register: organizationAdminProcedure
      .input(z.object({ title: z.string().trim().min(1).max(180), description: z.string().trim().max(4000).nullable(), storageKey: z.string().trim().min(1).max(1024), storageUrl: z.string().trim().max(2048), mimeType: z.string().trim().min(1).max(160), checksum: z.string().regex(/^[a-f0-9]{64}$/), version: z.string().trim().min(1).max(64), required: z.enum(["yes", "no"]) }))
      .mutation(({ ctx, input }) => registerDocument(ctx.organization, ctx.user.id, input)),
    acknowledge: organizationProcedure
      .input(z.object({ documentId: z.number().int().positive(), typedName: z.string().trim().min(2).max(180) }))
      .mutation(({ ctx, input }) => acknowledgeDocument(ctx.organization, ctx.user.id, input.typedName, input.documentId, `${ctx.req.headers.cookie || "no-session-cookie"}:${ctx.req.ip || "unknown"}:${ctx.req.headers["user-agent"] || ""}`)),
  }),
  notifications: router({
    list: organizationAdminProcedure.query(({ ctx }) => listNotificationRules(ctx.organization)),
    create: organizationAdminProcedure.input(z.object({ name: z.string().trim().min(1).max(160), eventType: z.enum(["task_due", "task_overdue", "document_pending", "learning_pending"]), channel: z.enum(["email", "sms", "slack", "teams"]) })).mutation(({ ctx, input }) => createNotificationRule(ctx.organization, input)),
  }),
  integrations: router({
    list: organizationAdminProcedure.query(({ ctx }) => listIntegrationConfigs(ctx.organization)),
    save: organizationAdminProcedure.input(z.object({ provider: z.enum(["zapier", "slack", "teams", "bamboohr", "workday", "rippling"]), webhookUrl: z.string().trim().url().max(2048).nullable() })).mutation(({ ctx, input }) => saveIntegrationConfig(ctx.organization, input)),
  }),
  learning: router({
    list: organizationProcedure.query(({ ctx }) => listLearningModules(ctx.organization, ctx.user.id)),
    complete: organizationProcedure.input(z.object({ moduleId: z.number().int().positive(), answers: z.array(z.number().int().min(0).max(9)).max(20).default([]) })).mutation(({ ctx, input }) => completeLearningModule(ctx.organization, ctx.user.id, input.moduleId, input.answers)),
    create: organizationAdminProcedure.input(z.object({ title: z.string().trim().min(1).max(180), description: z.string().trim().min(1).max(4000), resourceUrl: z.string().trim().url().max(2048).nullable(), videoUrl: z.string().trim().url().max(2048).nullable() })).mutation(({ ctx, input }) => createLearningModule(ctx.organization, input)),
    createCheck: organizationAdminProcedure.input(z.object({ moduleId: z.number().int().positive(), prompt: z.string().trim().min(1).max(2000), options: z.array(z.string().trim().min(1).max(240)).min(2).max(6), correctOption: z.number().int().min(0).max(5) })).mutation(({ ctx, input }) => { if (input.correctOption >= input.options.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Correct answer must reference an available option." }); return createLearningCheck(ctx.organization, input.moduleId, input); }),
  }),
  analytics: organizationAdminProcedure.query(({ ctx }) => getAnalyticsOverview(ctx.organization)),
  departmentReport: organizationAdminProcedure.query(({ ctx }) => getDepartmentCompletionReport(ctx.organization)),
  departmentReportCsv: organizationAdminProcedure.query(async ({ ctx }) => {
    const rows = await getDepartmentCompletionReport(ctx.organization);
    return ["department,total,completed,completionRate", ...rows.map(row => `${JSON.stringify(row.department)},${row.total},${row.completed},${row.completionRate}`)].join("\n");
  }),
  ai: router({
    draft: organizationAdminProcedure.input(z.object({ request: z.string().trim().min(8).max(4000) })).mutation(({ ctx, input }) => generateOnboardingDraft(ctx.organization, input.request)),
  }),
});
