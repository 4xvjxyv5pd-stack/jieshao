CREATE TABLE `inquiries` (
	`reference` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`customer` text NOT NULL,
	`contact` text NOT NULL,
	`items` text NOT NULL,
	`note` text NOT NULL,
	`status` text DEFAULT '新询价' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `created_at_idx` ON `inquiries` (`created_at`);