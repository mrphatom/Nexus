CREATE TABLE `employeeOnboardings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`startDate` timestamp NOT NULL,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employeeOnboardings_id` PRIMARY KEY(`id`),
	CONSTRAINT `employee_onboarding_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `onboardingSections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`linkLabel` varchar(120),
	`linkUrl` varchar(2048),
	`position` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `onboardingSections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `onboardingSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`companyName` varchar(120) NOT NULL,
	`welcomeMessage` text NOT NULL,
	`logoUrl` varchar(2048),
	`durationDays` int NOT NULL DEFAULT 30,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `onboardingSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `onboardingTasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sectionId` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`position` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `onboardingTasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `taskCompletions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeOnboardingId` int NOT NULL,
	`taskId` int NOT NULL,
	`completedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `taskCompletions_id` PRIMARY KEY(`id`),
	CONSTRAINT `employee_task_completion_unique` UNIQUE(`employeeOnboardingId`,`taskId`)
);
