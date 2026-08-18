import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  employeeOnboardings,
  InsertUser,
  onboardingSections,
  onboardingSettings,
  onboardingTasks,
  taskCompletions,
  users,
} from "../drizzle/schema";
import { calculateProgress, calculateSectionProgress } from "./onboarding/progress";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

const DEFAULT_SETTINGS = {
  companyName: "Your Company",
  welcomeMessage:
    "Welcome aboard. Your onboarding plan will guide you through each milestone, one step at a time.",
  durationDays: 30,
};

const DEFAULT_SECTIONS = [
  {
    title: "Welcome",
    description: "Start with the essentials and get oriented to your new experience.",
    tasks: ["Read your welcome note", "Review your first-week schedule"],
  },
  {
    title: "IT Setup",
    description: "Prepare the tools, access, and workspace you need to contribute.",
    tasks: ["Set up your work account", "Confirm access to core tools"],
  },
  {
    title: "HR Policies",
    description: "Understand the policies and people practices that support your work.",
    tasks: ["Review company policies", "Acknowledge required documents"],
  },
  {
    title: "Team Introductions",
    description: "Meet the people who will shape your day-to-day collaboration.",
    tasks: ["Meet your manager", "Introduce yourself to your team"],
  },
  {
    title: "Training",
    description: "Build confidence in the knowledge and practices required for your role.",
    tasks: ["Complete role foundations", "Set your first learning milestone"],
  },
] as const;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is unavailable");
  return db;
}

async function ensureDefaultOnboarding() {
  const db = await requireDb();
  let [settings] = await db.select().from(onboardingSettings).limit(1);
  if (!settings) {
    await db.insert(onboardingSettings).values(DEFAULT_SETTINGS);
    [settings] = await db.select().from(onboardingSettings).limit(1);
  }

  const sections = await db.select().from(onboardingSections).orderBy(asc(onboardingSections.position));
  if (sections.length === 0) {
    await db.insert(onboardingSections).values(
      DEFAULT_SECTIONS.map((section, position) => ({
        title: section.title,
        description: section.description,
        position,
      }))
    );
    const inserted = await db.select().from(onboardingSections).orderBy(asc(onboardingSections.position));
    await db.insert(onboardingTasks).values(
      inserted.flatMap(section => {
        const template = DEFAULT_SECTIONS.find(item => item.title === section.title);
        return (template?.tasks ?? []).map((title, position) => ({
          sectionId: section.id,
          title,
          position,
        }));
      })
    );
  }

  return settings!;
}

async function getContent() {
  const db = await requireDb();
  const settings = await ensureDefaultOnboarding();
  const sections = await db.select().from(onboardingSections).orderBy(asc(onboardingSections.position));
  const tasks = sections.length
    ? await db
        .select()
        .from(onboardingTasks)
        .where(inArray(onboardingTasks.sectionId, sections.map(section => section.id)))
        .orderBy(asc(onboardingTasks.position))
    : [];
  return { settings, sections, tasks };
}

export async function getOrganizationOnboardingContent(organizationId: number) {
  const db = await requireDb();
  let [settings] = await db
    .select()
    .from(onboardingSettings)
    .where(eq(onboardingSettings.organizationId, organizationId))
    .limit(1);
  if (!settings) {
    await db.insert(onboardingSettings).values({ ...DEFAULT_SETTINGS, organizationId });
    await db.insert(onboardingSections).values(DEFAULT_SECTIONS.map((section, position) => ({ organizationId, title: section.title, description: section.description, position })));
    const createdSections = await db.select().from(onboardingSections).where(eq(onboardingSections.organizationId, organizationId)).orderBy(asc(onboardingSections.position));
    await db.insert(onboardingTasks).values(createdSections.flatMap(section => (DEFAULT_SECTIONS.find(item => item.title === section.title)?.tasks ?? []).map((title, position) => ({ sectionId: section.id, title, position }))));
    [settings] = await db.select().from(onboardingSettings).where(eq(onboardingSettings.organizationId, organizationId)).limit(1);
  }
  const sections = await db
    .select()
    .from(onboardingSections)
    .where(eq(onboardingSections.organizationId, organizationId))
    .orderBy(asc(onboardingSections.position));
  const tasks = sections.length
    ? await db
        .select()
        .from(onboardingTasks)
        .where(inArray(onboardingTasks.sectionId, sections.map(section => section.id)))
        .orderBy(asc(onboardingTasks.position))
    : [];
  return { settings: settings!, sections, tasks };
}

function assembleSections(
  sections: Awaited<ReturnType<typeof getContent>>["sections"],
  tasks: Awaited<ReturnType<typeof getContent>>["tasks"],
  completedTaskIds = new Set<number>()
) {
  return sections.map(section => {
    const sectionTasks = tasks
      .filter(task => task.sectionId === section.id)
      .map(task => ({ ...task, completed: completedTaskIds.has(task.id) }));
    const completedTasks = sectionTasks.filter(task => task.completed).length;
    return {
      ...section,
      tasks: sectionTasks,
      completedTasks,
      progress: calculateSectionProgress(sectionTasks.length, completedTasks),
    };
  });
}

async function ensureEmployeeOnboarding(userId: number, organizationId?: number) {
  const db = await requireDb();
  let [onboarding] = await db
    .select()
    .from(employeeOnboardings)
    .where(organizationId ? and(eq(employeeOnboardings.userId, userId), eq(employeeOnboardings.organizationId, organizationId)) : eq(employeeOnboardings.userId, userId))
    .limit(1);
  if (!onboarding) {
    await db.insert(employeeOnboardings).values({ userId, organizationId, startDate: new Date() });
    [onboarding] = await db
      .select()
      .from(employeeOnboardings)
      .where(organizationId ? and(eq(employeeOnboardings.userId, userId), eq(employeeOnboardings.organizationId, organizationId)) : eq(employeeOnboardings.userId, userId))
      .limit(1);
  }
  return onboarding!;
}

export async function getEmployeeDashboard(userId: number, organizationId?: number) {
  const db = await requireDb();
  const [{ settings, sections, tasks }, onboarding] = await Promise.all([
    organizationId ? getOrganizationOnboardingContent(organizationId) : getContent(),
    ensureEmployeeOnboarding(userId, organizationId),
  ]);
  const completions = await db
    .select({ taskId: taskCompletions.taskId })
    .from(taskCompletions)
    .where(eq(taskCompletions.employeeOnboardingId, onboarding.id));
  const completedTaskIds = new Set(completions.map(completion => completion.taskId));
  const completedTasks = tasks.filter(task => completedTaskIds.has(task.id)).length;
  const progress = calculateProgress(tasks.length, completedTasks);

  if (progress === 100 && !onboarding.completedAt) {
    await db
      .update(employeeOnboardings)
      .set({ completedAt: new Date() })
      .where(eq(employeeOnboardings.id, onboarding.id));
    onboarding.completedAt = new Date();
  }
  if (progress < 100 && onboarding.completedAt) {
    await db
      .update(employeeOnboardings)
      .set({ completedAt: null })
      .where(eq(employeeOnboardings.id, onboarding.id));
    onboarding.completedAt = null;
  }

  return {
    settings,
    onboarding,
    sections: assembleSections(sections, tasks, completedTaskIds),
    totalTasks: tasks.length,
    completedTasks,
    progress,
  };
}

export async function setTaskCompletion(userId: number, taskId: number, complete: boolean, organizationId?: number) {
  const db = await requireDb();
  const onboarding = await ensureEmployeeOnboarding(userId, organizationId);
  const [task] = await db.select().from(onboardingTasks).where(eq(onboardingTasks.id, taskId)).limit(1);
  if (!task) throw new Error("Task not found");
  if (organizationId) {
    const content = await getOrganizationOnboardingContent(organizationId);
    if (!content.tasks.some(item => item.id === taskId)) throw new Error("Task not found in the active organization");
  }

  if (complete) {
    await db
      .insert(taskCompletions)
      .values({ employeeOnboardingId: onboarding.id, taskId })
      .onDuplicateKeyUpdate({ set: { completedAt: new Date() } });
  } else {
    await db
      .delete(taskCompletions)
      .where(
        and(
          eq(taskCompletions.employeeOnboardingId, onboarding.id),
          eq(taskCompletions.taskId, taskId)
        )
      );
  }
  return getEmployeeDashboard(userId, organizationId);
}

export async function getAdminOverview(organizationId?: number) {
  const db = await requireDb();
  const { settings, sections, tasks } = organizationId ? await getOrganizationOnboardingContent(organizationId) : await getContent();
  const employees = await db
    .select({
      id: employeeOnboardings.id,
      startDate: employeeOnboardings.startDate,
      completedAt: employeeOnboardings.completedAt,
      userId: users.id,
      name: users.name,
      email: users.email,
    })
    .from(employeeOnboardings)
    .innerJoin(users, eq(employeeOnboardings.userId, users.id))
    .where(organizationId ? and(eq(users.role, "user"), eq(employeeOnboardings.organizationId, organizationId)) : eq(users.role, "user"))
    .orderBy(desc(employeeOnboardings.startDate));
  const completionRows = employees.length
    ? await db
        .select({
          employeeOnboardingId: taskCompletions.employeeOnboardingId,
          taskId: taskCompletions.taskId,
        })
        .from(taskCompletions)
        .where(inArray(taskCompletions.employeeOnboardingId, employees.map(employee => employee.id)))
    : [];
  const knownTaskIds = new Set(tasks.map(task => task.id));

  return {
    settings,
    sections: assembleSections(sections, tasks),
    totalTasks: tasks.length,
    employees: employees.map(employee => {
      const completedTasks = completionRows.filter(
        completion =>
          completion.employeeOnboardingId === employee.id && knownTaskIds.has(completion.taskId)
      ).length;
      const progress = calculateProgress(tasks.length, completedTasks);
      return { ...employee, completedTasks, progress };
    }),
  };
}

export async function updateOnboardingSettings(input: {
  companyName: string;
  welcomeMessage: string;
  logoUrl: string | null;
  welcomeVideoUrl: string | null;
  welcomeVideoTitle: string | null;
  durationDays: number;
}, organizationId?: number) {
  const db = await requireDb();
  const settings = organizationId ? (await getOrganizationOnboardingContent(organizationId)).settings : await ensureDefaultOnboarding();
  await db.update(onboardingSettings).set(input).where(eq(onboardingSettings.id, settings.id));
}

export async function createSection(input: {
  title: string;
  description: string;
  linkLabel: string | null;
  linkUrl: string | null;
}, organizationId?: number) {
  const db = await requireDb();
  if (organizationId) await getOrganizationOnboardingContent(organizationId); else await ensureDefaultOnboarding();
  const [last] = await db
    .select({ position: sql<number>`coalesce(max(${onboardingSections.position}), -1)` })
    .from(onboardingSections)
    .where(organizationId ? eq(onboardingSections.organizationId, organizationId) : undefined);
  await db.insert(onboardingSections).values({ ...input, organizationId, position: Number(last?.position ?? -1) + 1 });
}

export async function updateSection(
  sectionId: number,
  input: { title: string; description: string; linkLabel: string | null; linkUrl: string | null },
  organizationId?: number
) {
  const db = await requireDb();
  await db.update(onboardingSections).set(input).where(organizationId ? and(eq(onboardingSections.id, sectionId), eq(onboardingSections.organizationId, organizationId)) : eq(onboardingSections.id, sectionId));
}

export async function deleteSection(sectionId: number, organizationId?: number) {
  const db = await requireDb();
  if (organizationId) {
    const [section] = await db.select({ id: onboardingSections.id }).from(onboardingSections).where(and(eq(onboardingSections.id, sectionId), eq(onboardingSections.organizationId, organizationId))).limit(1);
    if (!section) throw new Error("Section not found in the active organization");
  }
  const tasks = await db
    .select({ id: onboardingTasks.id })
    .from(onboardingTasks)
    .where(eq(onboardingTasks.sectionId, sectionId));
  if (tasks.length) {
    const taskIds = tasks.map(task => task.id);
    await db.delete(taskCompletions).where(inArray(taskCompletions.taskId, taskIds));
    await db.delete(onboardingTasks).where(inArray(onboardingTasks.id, taskIds));
  }
  await db.delete(onboardingSections).where(eq(onboardingSections.id, sectionId));
}

export async function reorderSections(sectionIds: number[], organizationId?: number) {
  const db = await requireDb();
  const sections = await db.select({ id: onboardingSections.id }).from(onboardingSections).where(organizationId ? eq(onboardingSections.organizationId, organizationId) : undefined);
  if (
    sections.length !== sectionIds.length ||
    new Set(sectionIds).size !== sectionIds.length ||
    sections.some(section => !sectionIds.includes(section.id))
  ) {
    throw new Error("Section order does not match the current configuration");
  }
  await db.transaction(async tx => {
    for (let position = 0; position < sectionIds.length; position += 1) {
      const id = sectionIds[position];
      await tx.update(onboardingSections).set({ position }).where(eq(onboardingSections.id, id));
    }
  });
}

export async function createTask(input: { sectionId: number; title: string; description: string | null }, organizationId?: number) {
  const db = await requireDb();
  const [section] = await db
    .select({ id: onboardingSections.id })
    .from(onboardingSections)
    .where(organizationId ? and(eq(onboardingSections.id, input.sectionId), eq(onboardingSections.organizationId, organizationId)) : eq(onboardingSections.id, input.sectionId))
    .limit(1);
  if (!section) throw new Error("Section not found");
  const [last] = await db
    .select({ position: sql<number>`coalesce(max(${onboardingTasks.position}), -1)` })
    .from(onboardingTasks)
    .where(eq(onboardingTasks.sectionId, input.sectionId));
  await db.insert(onboardingTasks).values({
    ...input,
    position: Number(last?.position ?? -1) + 1,
  });
}

export async function updateTask(taskId: number, input: { title: string; description: string | null }, organizationId?: number) {
  const db = await requireDb();
  const content = organizationId ? await getOrganizationOnboardingContent(organizationId) : null;
  if (content && !content.tasks.some(task => task.id === taskId)) throw new Error("Task not found in the active organization");
  await db.update(onboardingTasks).set(input).where(eq(onboardingTasks.id, taskId));
}

export async function deleteTask(taskId: number, organizationId?: number) {
  const db = await requireDb();
  const content = organizationId ? await getOrganizationOnboardingContent(organizationId) : null;
  if (content && !content.tasks.some(task => task.id === taskId)) throw new Error("Task not found in the active organization");
  await db.delete(taskCompletions).where(eq(taskCompletions.taskId, taskId));
  await db.delete(onboardingTasks).where(eq(onboardingTasks.id, taskId));
}
