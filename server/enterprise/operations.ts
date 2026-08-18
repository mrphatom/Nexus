import { asc, count, eq, inArray } from "drizzle-orm";
import {
  employeeOnboardings,
  integrationConfigs,
  learningChecks,
  learningCompletions,
  learningModules,
  notificationDeliveries,
  notificationRules,
  onboardingDocuments,
  users,
} from "../../drizzle/schema";
import { getDb } from "../db";
import type { OrganizationContext } from "./documents";
import { isAllowedIntegrationUrl } from "./integrationPolicy";
import { scoreKnowledgeCheck } from "./learningPolicy";

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is unavailable");
  return db;
}

export async function listNotificationRules(context: OrganizationContext) {
  const db = await requireDb();
  return db.select().from(notificationRules).where(eq(notificationRules.organizationId, context.organizationId)).orderBy(asc(notificationRules.createdAt));
}

export async function createNotificationRule(context: OrganizationContext, input: { name: string; eventType: "task_due" | "task_overdue" | "document_pending" | "learning_pending"; channel: "email" | "sms" | "slack" | "teams" }) {
  const db = await requireDb();
  await db.insert(notificationRules).values({ organizationId: context.organizationId, ...input, enabled: "no" });
}

export async function listIntegrationConfigs(context: OrganizationContext) {
  const db = await requireDb();
  return db.select().from(integrationConfigs).where(eq(integrationConfigs.organizationId, context.organizationId)).orderBy(asc(integrationConfigs.createdAt));
}

export async function saveIntegrationConfig(context: OrganizationContext, input: { provider: "zapier" | "slack" | "teams" | "bamboohr" | "workday" | "rippling"; webhookUrl: string | null }) {
  const db = await requireDb();
  if (input.webhookUrl && !isAllowedIntegrationUrl(input.webhookUrl)) throw new Error("Integration destinations must be public HTTPS URLs");
  const existing = await db.select().from(integrationConfigs).where(eq(integrationConfigs.organizationId, context.organizationId));
  const match = existing.find(item => item.provider === input.provider);
  if (match) {
    await db.update(integrationConfigs).set({ webhookUrl: input.webhookUrl, enabled: "no" }).where(eq(integrationConfigs.id, match.id));
    return;
  }
  await db.insert(integrationConfigs).values({ organizationId: context.organizationId, provider: input.provider, webhookUrl: input.webhookUrl, enabled: "no" });
}

export async function listLearningModules(context: OrganizationContext, userId: number) {
  const db = await requireDb();
  const modules = await db.select().from(learningModules).where(eq(learningModules.organizationId, context.organizationId)).orderBy(asc(learningModules.position));
  const completions = await db.select().from(learningCompletions).where(eq(learningCompletions.userId, userId));
  const checks = modules.length
    ? await db.select().from(learningChecks).where(inArray(learningChecks.learningModuleId, modules.map(module => module.id))).orderBy(asc(learningChecks.position))
    : [];
  return modules.map(module => ({
    ...module,
    completedAt: completions.find(item => item.learningModuleId === module.id)?.completedAt ?? null,
    checks: checks.filter(check => check.learningModuleId === module.id).map(check => ({ id: check.id, prompt: check.prompt, options: JSON.parse(check.optionsJson) as string[], position: check.position })),
  }));
}

export async function createLearningModule(context: OrganizationContext, input: { title: string; description: string; resourceUrl: string | null; videoUrl: string | null }) {
  const db = await requireDb();
  const modules = await db.select().from(learningModules).where(eq(learningModules.organizationId, context.organizationId));
  await db.insert(learningModules).values({ organizationId: context.organizationId, ...input, position: modules.length, passingScore: 100 });
}

export async function completeLearningModule(context: OrganizationContext, userId: number, moduleId: number, answers: number[]) {
  const db = await requireDb();
  const [module] = await db.select().from(learningModules).where(eq(learningModules.id, moduleId)).limit(1);
  if (!module || module.organizationId !== context.organizationId) throw new Error("Learning module not found in the active organization");
  const checks = await db.select().from(learningChecks).where(eq(learningChecks.learningModuleId, moduleId));
  const score = checks.length ? scoreKnowledgeCheck(checks.map(check => check.correctOption), answers) : 100;
  if (score < module.passingScore) return { score, requiredScore: module.passingScore, passed: false };
  await db.insert(learningCompletions).values({ organizationId: context.organizationId, learningModuleId: moduleId, userId, score }).onDuplicateKeyUpdate({ set: { score, completedAt: new Date() } });
  return { score, requiredScore: module.passingScore, passed: true };
}

export async function createLearningCheck(context: OrganizationContext, moduleId: number, input: { prompt: string; options: string[]; correctOption: number }) {
  const db = await requireDb();
  const [module] = await db.select().from(learningModules).where(eq(learningModules.id, moduleId)).limit(1);
  if (!module || module.organizationId !== context.organizationId) throw new Error("Learning module not found in the active organization");
  const checks = await db.select().from(learningChecks).where(eq(learningChecks.learningModuleId, moduleId));
  await db.insert(learningChecks).values({ learningModuleId: moduleId, prompt: input.prompt, optionsJson: JSON.stringify(input.options), correctOption: input.correctOption, position: checks.length });
}

export async function getAnalyticsOverview(context: OrganizationContext) {
  const db = await requireDb();
  const [documents, modules, rules, deliveries] = await Promise.all([
    db.select({ value: count() }).from(onboardingDocuments).where(eq(onboardingDocuments.organizationId, context.organizationId)),
    db.select({ value: count() }).from(learningModules).where(eq(learningModules.organizationId, context.organizationId)),
    db.select({ value: count() }).from(notificationRules).where(eq(notificationRules.organizationId, context.organizationId)),
    db.select({ value: count() }).from(notificationDeliveries).where(eq(notificationDeliveries.organizationId, context.organizationId)),
  ]);
  return { documentCount: Number(documents[0]?.value ?? 0), learningModuleCount: Number(modules[0]?.value ?? 0), notificationRuleCount: Number(rules[0]?.value ?? 0), notificationDeliveryCount: Number(deliveries[0]?.value ?? 0) };
}

export async function getDepartmentCompletionReport(context: OrganizationContext) {
  const db = await requireDb();
  const rows = await db.select({ department: users.department, completedAt: employeeOnboardings.completedAt }).from(employeeOnboardings).innerJoin(users, eq(users.id, employeeOnboardings.userId)).where(eq(employeeOnboardings.organizationId, context.organizationId));
  const groups = new Map<string, { department: string; total: number; completed: number }>();
  rows.forEach(row => { const department = row.department || "Unassigned"; const item = groups.get(department) || { department, total: 0, completed: 0 }; item.total += 1; if (row.completedAt) item.completed += 1; groups.set(department, item); });
  return Array.from(groups.values()).map(item => ({ ...item, completionRate: item.total ? Math.round((item.completed / item.total) * 100) : 0 }));
}

export async function generateOnboardingDraft(context: OrganizationContext, request: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured");
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model: "gemini-3.7-flash",
      store: false,
      system_instruction: "You are Nexus Assist. Return concise plain text for an administrator. Do not claim legal compliance, do not invent company facts, do not reveal data, and never propose actions outside the active organization.",
      input: `Active organization: ${context.organizationName}. Administrative request: ${request.slice(0, 4000)}`,
      generation_config: { thinking_level: "low", temperature: 0.3 },
    }),
  });
  if (!response.ok) throw new Error("Gemini request failed");
  const payload = await response.json() as { output_text?: string; output?: Array<{ content?: Array<{ text?: string }> }> };
  const text = payload.output_text || payload.output?.flatMap(item => item.content ?? []).map(item => item.text ?? "").join("\n");
  if (!text) throw new Error("Gemini returned no usable text");
  return text.slice(0, 8000);
}
