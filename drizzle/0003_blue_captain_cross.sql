CREATE TABLE `auditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`actorUserId` int,
	`action` varchar(120) NOT NULL,
	`resourceType` varchar(80) NOT NULL,
	`resourceId` varchar(80),
	`metadataJson` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `auditEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documentAcknowledgements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`documentId` int NOT NULL,
	`userId` int NOT NULL,
	`typedName` varchar(180) NOT NULL,
	`documentVersion` varchar(64) NOT NULL,
	`documentChecksum` varchar(128) NOT NULL,
	`auditFingerprint` varchar(128) NOT NULL,
	`acknowledgedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `documentAcknowledgements_id` PRIMARY KEY(`id`),
	CONSTRAINT `document_acknowledgement_unique` UNIQUE(`documentId`,`userId`,`documentChecksum`)
);
--> statement-breakpoint
CREATE TABLE `integrationConfigs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`provider` enum('zapier','slack','teams','bamboohr','workday','rippling') NOT NULL,
	`enabled` enum('yes','no') NOT NULL DEFAULT 'no',
	`webhookUrl` varchar(2048),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integrationConfigs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learningChecks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`learningModuleId` int NOT NULL,
	`prompt` text NOT NULL,
	`optionsJson` text NOT NULL,
	`correctOption` int NOT NULL,
	`position` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `learningChecks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learningCompletions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`learningModuleId` int NOT NULL,
	`userId` int NOT NULL,
	`score` int NOT NULL,
	`completedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `learningCompletions_id` PRIMARY KEY(`id`),
	CONSTRAINT `learning_completion_unique` UNIQUE(`learningModuleId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `learningModules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`resourceUrl` varchar(2048),
	`videoUrl` varchar(2048),
	`position` int NOT NULL,
	`passingScore` int NOT NULL DEFAULT 100,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `learningModules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notificationDeliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`notificationRuleId` int NOT NULL,
	`userId` int NOT NULL,
	`status` enum('queued','sent','skipped','failed') NOT NULL DEFAULT 'queued',
	`providerReference` varchar(256),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`deliveredAt` timestamp,
	CONSTRAINT `notificationDeliveries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notificationRules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`eventType` enum('task_due','task_overdue','document_pending','learning_pending') NOT NULL,
	`channel` enum('email','sms','slack','teams') NOT NULL,
	`enabled` enum('yes','no') NOT NULL DEFAULT 'no',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notificationRules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `onboardingDocuments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text,
	`storageKey` varchar(1024) NOT NULL,
	`storageUrl` varchar(2048) NOT NULL,
	`mimeType` varchar(160) NOT NULL,
	`checksum` varchar(128) NOT NULL,
	`version` varchar(64) NOT NULL,
	`required` enum('yes','no') NOT NULL DEFAULT 'yes',
	`createdByUserId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `onboardingDocuments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizationMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','admin','member') NOT NULL DEFAULT 'member',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizationMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `organization_member_unique` UNIQUE(`organizationId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`slug` varchar(96) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`),
	CONSTRAINT `organizations_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `employeeOnboardings` ADD `organizationId` int;--> statement-breakpoint
ALTER TABLE `onboardingSections` ADD `organizationId` int;--> statement-breakpoint
ALTER TABLE `onboardingSettings` ADD `organizationId` int;