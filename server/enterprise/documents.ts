import { and, asc, eq } from "drizzle-orm";
import { createHash } from "node:crypto";
import {
  auditEvents,
  documentAcknowledgements,
  onboardingDocuments,
  organizationMembers,
  organizations,
} from "../../drizzle/schema";
import { getDb } from "../db";
import type { User } from "../../drizzle/schema";
import { canManageOrganization, type OrganizationMembership } from "./tenantPolicy";

export type OrganizationContext = OrganizationMembership & { organizationName: string };

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is unavailable");
  return db;
}

export async function getOrganizationContext(user: User): Promise<OrganizationContext> {
  const db = await requireDb();
  const [existing] = await db
    .select({ organizationId: organizationMembers.organizationId, role: organizationMembers.role, organizationName: organizations.name })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
    .where(eq(organizationMembers.userId, user.id))
    .limit(1);
  if (existing) return existing;

  const slug = `workspace-${user.id}`;
  await db.insert(organizations).values({ name: `${user.name || "Nexus"} Workspace`, slug }).onDuplicateKeyUpdate({ set: { name: `${user.name || "Nexus"} Workspace` } });
  const [organization] = await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1);
  if (!organization) throw new Error("Unable to provision organization");
  const role = user.role === "admin" ? "owner" : "member";
  await db.insert(organizationMembers).values({ organizationId: organization.id, userId: user.id, role }).onDuplicateKeyUpdate({ set: { role } });
  return { organizationId: organization.id, organizationName: organization.name, role };
}

export async function listOrganizationDocuments(context: OrganizationContext, userId: number) {
  const db = await requireDb();
  const documents = await db
    .select()
    .from(onboardingDocuments)
    .where(eq(onboardingDocuments.organizationId, context.organizationId))
    .orderBy(asc(onboardingDocuments.createdAt));
  const acknowledgements = await db
    .select({ documentId: documentAcknowledgements.documentId, acknowledgedAt: documentAcknowledgements.acknowledgedAt })
    .from(documentAcknowledgements)
    .where(and(eq(documentAcknowledgements.organizationId, context.organizationId), eq(documentAcknowledgements.userId, userId)));
  const acknowledged = new Map(acknowledgements.map(item => [item.documentId, item.acknowledgedAt]));
  return documents.map(document => ({ ...document, acknowledgedAt: acknowledged.get(document.id) ?? null }));
}

export async function registerDocument(
  context: OrganizationContext,
  actorUserId: number,
  input: { title: string; description: string | null; storageKey: string; storageUrl: string; mimeType: string; checksum: string; version: string; required: "yes" | "no" }
) {
  if (!canManageOrganization(context)) throw new Error("Organization administrator access is required");
  const db = await requireDb();
  await db.insert(onboardingDocuments).values({ organizationId: context.organizationId, createdByUserId: actorUserId, ...input });
  await db.insert(auditEvents).values({ organizationId: context.organizationId, actorUserId, action: "document.registered", resourceType: "document", metadataJson: JSON.stringify({ title: input.title, version: input.version }) });
}

export async function acknowledgeDocument(
  context: OrganizationContext,
  userId: number,
  typedName: string,
  documentId: number,
  auditSource: string
) {
  const db = await requireDb();
  const [document] = await db.select().from(onboardingDocuments).where(and(eq(onboardingDocuments.id, documentId), eq(onboardingDocuments.organizationId, context.organizationId))).limit(1);
  if (!document) throw new Error("Document not found in the active organization");
  const auditFingerprint = createHash("sha256").update(`${context.organizationId}:${userId}:${auditSource}`).digest("hex");
  await db.insert(documentAcknowledgements).values({ organizationId: context.organizationId, documentId, userId, typedName, documentVersion: document.version, documentChecksum: document.checksum, auditFingerprint }).onDuplicateKeyUpdate({ set: { typedName, auditFingerprint, acknowledgedAt: new Date() } });
  await db.insert(auditEvents).values({ organizationId: context.organizationId, actorUserId: userId, action: "document.acknowledged", resourceType: "document", resourceId: String(documentId), metadataJson: JSON.stringify({ version: document.version, checksum: document.checksum }) });
}
