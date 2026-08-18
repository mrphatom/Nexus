import {
  int,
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
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const onboardingSettings = mysqlTable("onboardingSettings", {
  id: int("id").autoincrement().primaryKey(),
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
