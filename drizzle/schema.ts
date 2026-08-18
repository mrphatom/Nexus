import {
  int,
  index,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  department: varchar("department", { length: 120 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const organizations = mysqlTable("organizations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 96 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const organizationMembers = mysqlTable(
  "organizationMembers",
  {
    id: int("id").autoincrement().primaryKey(),
    organizationId: int("organizationId").notNull(),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", ["owner", "admin", "member"]).notNull().default("member"),
    active: mysqlEnum("active", ["yes", "no"]).notNull().default("yes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("organization_member_unique").on(table.organizationId, table.userId),
    index("organization_member_active_lookup").on(table.userId, table.active),
  ]
);

export const onboardingSettings = mysqlTable("onboardingSettings", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId"),
  companyName: varchar("companyName", { length: 120 }).notNull(),
  welcomeMessage: text("welcomeMessage").notNull(),
  logoUrl: varchar("logoUrl", { length: 2048 }),
  welcomeVideoUrl: varchar("welcomeVideoUrl", { length: 2048 }),
  welcomeVideoTitle: varchar("welcomeVideoTitle", { length: 160 }),
  durationDays: int("durationDays").notNull().default(30),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const onboardingSections = mysqlTable("onboardingSections", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId"),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  linkLabel: varchar("linkLabel", { length: 120 }),
  linkUrl: varchar("linkUrl", { length: 2048 }),
  position: int("position").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const onboardingTasks = mysqlTable("onboardingTasks", {
  id: int("id").autoincrement().primaryKey(),
  sectionId: int("sectionId").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  position: int("position").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const employeeOnboardings = mysqlTable(
  "employeeOnboardings",
  {
    id: int("id").autoincrement().primaryKey(),
    organizationId: int("organizationId"),
    userId: int("userId").notNull(),
    startDate: timestamp("startDate").notNull(),
    completedAt: timestamp("completedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("employee_onboarding_user_unique").on(table.userId)]
);

export const taskCompletions = mysqlTable(
  "taskCompletions",
  {
    id: int("id").autoincrement().primaryKey(),
    employeeOnboardingId: int("employeeOnboardingId").notNull(),
    taskId: int("taskId").notNull(),
    completedAt: timestamp("completedAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("employee_task_completion_unique").on(
      table.employeeOnboardingId,
      table.taskId
    ),
  ]
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type OnboardingSettings = typeof onboardingSettings.$inferSelect;
export type OnboardingSection = typeof onboardingSections.$inferSelect;
export type OnboardingTask = typeof onboardingTasks.$inferSelect;

export const onboardingDocuments = mysqlTable("onboardingDocuments", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description"),
  storageKey: varchar("storageKey", { length: 1024 }).notNull(),
  storageUrl: varchar("storageUrl", { length: 2048 }).notNull(),
  mimeType: varchar("mimeType", { length: 160 }).notNull(),
  checksum: varchar("checksum", { length: 128 }).notNull(),
  version: varchar("version", { length: 64 }).notNull(),
  required: mysqlEnum("required", ["yes", "no"]).notNull().default("yes"),
  createdByUserId: int("createdByUserId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const documentAcknowledgements = mysqlTable(
  "documentAcknowledgements",
  {
    id: int("id").autoincrement().primaryKey(),
    organizationId: int("organizationId").notNull(),
    documentId: int("documentId").notNull(),
    userId: int("userId").notNull(),
    typedName: varchar("typedName", { length: 180 }).notNull(),
    documentVersion: varchar("documentVersion", { length: 64 }).notNull(),
    documentChecksum: varchar("documentChecksum", { length: 128 }).notNull(),
    auditFingerprint: varchar("auditFingerprint", { length: 128 }).notNull(),
    acknowledgedAt: timestamp("acknowledgedAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("document_acknowledgement_unique").on(table.documentId, table.userId, table.documentChecksum)]
);

export const notificationRules = mysqlTable("notificationRules", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  eventType: mysqlEnum("eventType", ["task_due", "task_overdue", "document_pending", "learning_pending"]).notNull(),
  channel: mysqlEnum("channel", ["email", "sms", "slack", "teams"]).notNull(),
  enabled: mysqlEnum("enabled", ["yes", "no"]).notNull().default("no"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const notificationDeliveries = mysqlTable("notificationDeliveries", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  notificationRuleId: int("notificationRuleId").notNull(),
  userId: int("userId").notNull(),
  status: mysqlEnum("status", ["queued", "sent", "skipped", "failed"]).notNull().default("queued"),
  providerReference: varchar("providerReference", { length: 256 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  deliveredAt: timestamp("deliveredAt"),
});

export const integrationConfigs = mysqlTable("integrationConfigs", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  provider: mysqlEnum("provider", ["zapier", "slack", "teams", "bamboohr", "workday", "rippling"]).notNull(),
  enabled: mysqlEnum("enabled", ["yes", "no"]).notNull().default("no"),
  webhookUrl: varchar("webhookUrl", { length: 2048 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const learningModules = mysqlTable("learningModules", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  resourceUrl: varchar("resourceUrl", { length: 2048 }),
  videoUrl: varchar("videoUrl", { length: 2048 }),
  position: int("position").notNull(),
  passingScore: int("passingScore").notNull().default(100),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const learningChecks = mysqlTable("learningChecks", {
  id: int("id").autoincrement().primaryKey(),
  learningModuleId: int("learningModuleId").notNull(),
  prompt: text("prompt").notNull(),
  optionsJson: text("optionsJson").notNull(),
  correctOption: int("correctOption").notNull(),
  position: int("position").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const learningCompletions = mysqlTable(
  "learningCompletions",
  {
    id: int("id").autoincrement().primaryKey(),
    organizationId: int("organizationId").notNull(),
    learningModuleId: int("learningModuleId").notNull(),
    userId: int("userId").notNull(),
    score: int("score").notNull(),
    completedAt: timestamp("completedAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("learning_completion_unique").on(table.learningModuleId, table.userId)]
);

export const auditEvents = mysqlTable("auditEvents", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  actorUserId: int("actorUserId"),
  action: varchar("action", { length: 120 }).notNull(),
  resourceType: varchar("resourceType", { length: 80 }).notNull(),
  resourceId: varchar("resourceId", { length: 80 }),
  metadataJson: text("metadataJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
