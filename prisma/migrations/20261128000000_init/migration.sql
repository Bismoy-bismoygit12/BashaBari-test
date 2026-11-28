-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(120) NOT NULL,
    `email` VARCHAR(180) NULL,
    `phoneNormalized` VARCHAR(20) NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('HOMEOWNER', 'TENANT', 'ADMIN') NOT NULL,
    `status` ENUM('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION') NOT NULL DEFAULT 'ACTIVE',
    `language` ENUM('EN', 'BN') NOT NULL DEFAULT 'EN',
    `contactVerified` BOOLEAN NOT NULL DEFAULT false,
    `suspendedAt` DATETIME(3) NULL,
    `suspendedReason` VARCHAR(500) NULL,
    `suspendedById` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_phoneNormalized_key`(`phoneNormalized`),
    INDEX `users_role_status_createdAt_id_idx`(`role`, `status`, `createdAt`, `id`),
    INDEX `users_fullName_idx`(`fullName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(64) NOT NULL,
    `tokenDigest` VARCHAR(64) NOT NULL,
    `clientType` VARCHAR(16) NOT NULL DEFAULT 'WEB',
    `userAgent` VARCHAR(255) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sessions_tokenDigest_key`(`tokenDigest`),
    INDEX `sessions_userId_expiresAt_idx`(`userId`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(64) NOT NULL,
    `tokenDigest` VARCHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_tokenDigest_key`(`tokenDigest`),
    INDEX `password_reset_tokens_userId_expiresAt_idx`(`userId`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `properties` (
    `id` VARCHAR(191) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `addressLine` VARCHAR(255) NOT NULL,
    `area` VARCHAR(80) NOT NULL,
    `city` VARCHAR(80) NOT NULL DEFAULT 'Dhaka',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `properties_homeownerId_createdAt_id_idx`(`homeownerId`, `createdAt`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `units` (
    `id` VARCHAR(191) NOT NULL,
    `propertyId` VARCHAR(64) NOT NULL,
    `homeId` VARCHAR(32) NOT NULL,
    `unitCode` VARCHAR(32) NOT NULL,
    `floorLabel` VARCHAR(32) NULL,
    `defaultRentPaisa` BIGINT NOT NULL,
    `defaultServicePaisa` BIGINT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `units_homeId_key`(`homeId`),
    INDEX `units_propertyId_unitCode_idx`(`propertyId`, `unitCode`),
    UNIQUE INDEX `units_propertyId_unitCode_key`(`propertyId`, `unitCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tenancies` (
    `id` VARCHAR(191) NOT NULL,
    `unitId` VARCHAR(64) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `tenantId` VARCHAR(64) NULL,
    `status` ENUM('INVITED', 'ACTIVE', 'MOVED_OUT', 'CANCELLED') NOT NULL DEFAULT 'INVITED',
    `monthlyRentPaisa` BIGINT NOT NULL,
    `fixedServiceChargePaisa` BIGINT NOT NULL,
    `securityDepositPaisa` BIGINT NOT NULL DEFAULT 0,
    `advanceRentPaisa` BIGINT NOT NULL DEFAULT 0,
    `openingArrearsPaisa` BIGINT NOT NULL DEFAULT 0,
    `openingArrearsBilled` BOOLEAN NOT NULL DEFAULT false,
    `dueDay` INTEGER NOT NULL DEFAULT 10,
    `moveInDate` DATETIME(3) NOT NULL,
    `moveOutDate` DATETIME(3) NULL,
    `preferredLanguage` ENUM('EN', 'BN') NOT NULL DEFAULT 'EN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tenancies_homeownerId_status_moveInDate_id_idx`(`homeownerId`, `status`, `moveInDate`, `id`),
    INDEX `tenancies_tenantId_status_moveInDate_id_idx`(`tenantId`, `status`, `moveInDate`, `id`),
    INDEX `tenancies_unitId_status_idx`(`unitId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tenant_invitations` (
    `id` VARCHAR(191) NOT NULL,
    `unitId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `tokenDigest` VARCHAR(64) NOT NULL,
    `otpDigest` VARCHAR(64) NOT NULL,
    `inviteeName` VARCHAR(120) NOT NULL,
    `inviteePhone` VARCHAR(20) NOT NULL,
    `inviteeEmail` VARCHAR(180) NULL,
    `monthlyRentPaisa` BIGINT NOT NULL,
    `fixedServicePaisa` BIGINT NOT NULL,
    `securityDepositPaisa` BIGINT NOT NULL DEFAULT 0,
    `advanceRentPaisa` BIGINT NOT NULL DEFAULT 0,
    `openingArrearsPaisa` BIGINT NOT NULL DEFAULT 0,
    `dueDay` INTEGER NOT NULL DEFAULT 10,
    `moveInDate` DATETIME(3) NOT NULL,
    `language` ENUM('EN', 'BN') NOT NULL DEFAULT 'EN',
    `status` ENUM('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    `expiresAt` DATETIME(3) NOT NULL,
    `acceptedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tenant_invitations_tokenDigest_key`(`tokenDigest`),
    INDEX `tenant_invitations_unitId_status_expiresAt_idx`(`unitId`, `status`, `expiresAt`),
    INDEX `tenant_invitations_homeownerId_createdAt_idx`(`homeownerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoices` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceNumber` VARCHAR(48) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `billingPeriod` VARCHAR(7) NOT NULL,
    `status` ENUM('UNPAID', 'PARTIALLY_PAID', 'PAID', 'VOID') NOT NULL DEFAULT 'UNPAID',
    `totalAmountPaisa` BIGINT NOT NULL,
    `paidAmountPaisa` BIGINT NOT NULL DEFAULT 0,
    `remainingAmountPaisa` BIGINT NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dueAt` DATETIME(3) NOT NULL,
    `paidAt` DATETIME(3) NULL,
    `lastReminderAt` DATETIME(3) NULL,
    `activePtpSummary` VARCHAR(120) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `invoices_invoiceNumber_key`(`invoiceNumber`),
    INDEX `invoices_tenancyId_issuedAt_id_idx`(`tenancyId`, `issuedAt`, `id`),
    INDEX `invoices_homeownerId_billingPeriod_status_id_idx`(`homeownerId`, `billingPeriod`, `status`, `id`),
    INDEX `invoices_status_dueAt_id_idx`(`status`, `dueAt`, `id`),
    UNIQUE INDEX `invoices_tenancyId_billingPeriod_key`(`tenancyId`, `billingPeriod`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoice_lines` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `lineType` ENUM('RENT', 'SERVICE_CHARGE', 'OPENING_ARREARS', 'LATE_FEE', 'ADJUSTMENT') NOT NULL,
    `description` VARCHAR(200) NOT NULL,
    `amountPaisa` BIGINT NOT NULL,
    `paidPaisa` BIGINT NOT NULL DEFAULT 0,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `invoice_lines_invoiceId_lineType_idx`(`invoiceId`, `lineType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_attempts` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `method` ENUM('BKASH', 'NAGAD', 'ROCKET', 'CARD', 'BANK', 'CASH') NOT NULL,
    `provider` VARCHAR(32) NOT NULL,
    `idempotencyKey` VARCHAR(128) NOT NULL,
    `providerTxnId` VARCHAR(128) NULL,
    `amountPaisa` BIGINT NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'BDT',
    `status` ENUM('INITIATED', 'PENDING_PROVIDER', 'CONFIRMED', 'FAILED', 'EXPIRED', 'UNKNOWN_RECONCILE') NOT NULL DEFAULT 'INITIATED',
    `isAutoPay` BOOLEAN NOT NULL DEFAULT false,
    `checkoutUrl` VARCHAR(500) NULL,
    `failureReason` VARCHAR(300) NULL,
    `nextRetryAt` DATETIME(3) NULL,
    `providerPayload` JSON NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `confirmedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_attempts_idempotencyKey_key`(`idempotencyKey`),
    INDEX `payment_attempts_invoiceId_status_createdAt_idx`(`invoiceId`, `status`, `createdAt`),
    UNIQUE INDEX `payment_attempts_provider_providerTxnId_key`(`provider`, `providerTxnId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_ledger` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `method` ENUM('BKASH', 'NAGAD', 'ROCKET', 'CARD', 'BANK', 'CASH') NOT NULL,
    `provider` VARCHAR(32) NOT NULL,
    `providerTxnId` VARCHAR(128) NULL,
    `referenceKey` VARCHAR(128) NOT NULL,
    `amountPaisa` BIGINT NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'BDT',
    `paidDate` DATETIME(3) NOT NULL,
    `confirmedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `recordedById` VARCHAR(64) NULL,
    `reconciliationFlag` BOOLEAN NOT NULL DEFAULT false,
    `excessPaisa` BIGINT NOT NULL DEFAULT 0,
    `notes` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payment_ledger_referenceKey_key`(`referenceKey`),
    INDEX `payment_ledger_invoiceId_confirmedAt_id_idx`(`invoiceId`, `confirmedAt`, `id`),
    INDEX `payment_ledger_tenancyId_confirmedAt_id_idx`(`tenancyId`, `confirmedAt`, `id`),
    INDEX `payment_ledger_homeownerId_confirmedAt_id_idx`(`homeownerId`, `confirmedAt`, `id`),
    UNIQUE INDEX `payment_ledger_provider_providerTxnId_key`(`provider`, `providerTxnId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_allocations` (
    `id` VARCHAR(191) NOT NULL,
    `paymentId` VARCHAR(64) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `invoiceLineId` VARCHAR(64) NULL,
    `amountPaisa` BIGINT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `payment_allocations_paymentId_idx`(`paymentId`),
    INDEX `payment_allocations_invoiceId_idx`(`invoiceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `offline_payment_proofs` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `submittedById` VARCHAR(64) NOT NULL,
    `method` ENUM('BKASH', 'NAGAD', 'ROCKET', 'CARD', 'BANK', 'CASH') NOT NULL,
    `amountPaisa` BIGINT NOT NULL,
    `externalRef` VARCHAR(120) NOT NULL,
    `paidDate` DATETIME(3) NOT NULL,
    `notes` VARCHAR(500) NULL,
    `status` ENUM('PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    `reviewedById` VARCHAR(64) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `reviewNote` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `offline_payment_proofs_invoiceId_status_createdAt_idx`(`invoiceId`, `status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipts` (
    `id` VARCHAR(191) NOT NULL,
    `receiptNumber` VARCHAR(48) NOT NULL,
    `paymentId` VARCHAR(64) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `pdfStatus` VARCHAR(24) NOT NULL DEFAULT 'READY',
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `receipts_receiptNumber_key`(`receiptNumber`),
    UNIQUE INDEX `receipts_paymentId_key`(`paymentId`),
    INDEX `receipts_invoiceId_idx`(`invoiceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `autopay_mandates` (
    `id` VARCHAR(191) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `provider` VARCHAR(32) NOT NULL,
    `status` ENUM('NOT_CONFIGURED', 'ACTIVE', 'RETRYING', 'EXHAUSTED', 'CANCELLED', 'REQUIRES_REAUTHORIZATION') NOT NULL DEFAULT 'NOT_CONFIGURED',
    `authorizedMaxPaisa` BIGINT NOT NULL,
    `scheduleDay` INTEGER NOT NULL DEFAULT 10,
    `consentReference` VARCHAR(128) NULL,
    `nextAttemptAt` DATETIME(3) NULL,
    `retryCount` INTEGER NOT NULL DEFAULT 0,
    `maxRetries` INTEGER NOT NULL DEFAULT 3,
    `lastFailureReason` VARCHAR(300) NULL,
    `requiresReauthReason` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `autopay_mandates_status_nextAttemptAt_id_idx`(`status`, `nextAttemptAt`, `id`),
    UNIQUE INDEX `autopay_mandates_tenancyId_provider_key`(`tenancyId`, `provider`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promise_to_pay_plans` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `proposedById` VARCHAR(64) NOT NULL,
    `status` ENUM('PROPOSED', 'APPROVED', 'DECLINED', 'REVISION_REQUESTED', 'COMPLETED', 'MISSED', 'CANCELLED') NOT NULL DEFAULT 'PROPOSED',
    `coveredAmountPaisa` BIGINT NOT NULL,
    `notes` VARCHAR(500) NULL,
    `homeownerNote` VARCHAR(500) NULL,
    `decidedById` VARCHAR(64) NULL,
    `decidedAt` DATETIME(3) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `promise_to_pay_plans_invoiceId_status_createdAt_idx`(`invoiceId`, `status`, `createdAt`),
    INDEX `promise_to_pay_plans_tenancyId_status_idx`(`tenancyId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `promise_installments` (
    `id` VARCHAR(191) NOT NULL,
    `planId` VARCHAR(64) NOT NULL,
    `installmentNo` INTEGER NOT NULL,
    `dueDate` DATETIME(3) NOT NULL,
    `amountPaisa` BIGINT NOT NULL,
    `paidPaisa` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('PENDING', 'PAID', 'MISSED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `paidAt` DATETIME(3) NULL,

    INDEX `promise_installments_planId_installmentNo_idx`(`planId`, `installmentNo`),
    INDEX `promise_installments_status_dueDate_id_idx`(`status`, `dueDate`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reminder_schedules` (
    `id` VARCHAR(191) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `channelsJson` JSON NOT NULL,
    `invoiceDay` INTEGER NOT NULL DEFAULT 1,
    `preDueDay` INTEGER NOT NULL DEFAULT 5,
    `dueDay` INTEGER NOT NULL DEFAULT 10,
    `firstOverdueDay` INTEGER NOT NULL DEFAULT 12,
    `repeatOverdueIntervalDays` INTEGER NOT NULL DEFAULT 5,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `reminder_schedules_tenancyId_enabled_idx`(`tenancyId`, `enabled`),
    UNIQUE INDEX `reminder_schedules_tenancyId_key`(`tenancyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reminder_links` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `tokenDigest` VARCHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reminder_links_tokenDigest_key`(`tokenDigest`),
    INDEX `reminder_links_invoiceId_expiresAt_idx`(`invoiceId`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reminder_logs` (
    `id` VARCHAR(191) NOT NULL,
    `occurrenceKey` VARCHAR(128) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `channel` ENUM('EMAIL', 'SMS', 'WHATSAPP') NOT NULL,
    `language` ENUM('EN', 'BN') NOT NULL,
    `templateKey` VARCHAR(80) NOT NULL,
    `renderedBody` TEXT NOT NULL,
    `status` ENUM('QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED_PAID', 'SKIPPED_COVERED_PTP', 'AMBIGUOUS_RECONCILE') NOT NULL DEFAULT 'QUEUED',
    `providerMessageId` VARCHAR(128) NULL,
    `failureReason` VARCHAR(300) NULL,
    `scheduledFor` DATETIME(3) NOT NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reminder_logs_occurrenceKey_key`(`occurrenceKey`),
    INDEX `reminder_logs_tenancyId_scheduledFor_id_idx`(`tenancyId`, `scheduledFor`, `id`),
    INDEX `reminder_logs_status_scheduledFor_id_idx`(`status`, `scheduledFor`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_problem_reports` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(64) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `reportedPhone` VARCHAR(20) NOT NULL,
    `issueSummary` VARCHAR(800) NOT NULL,
    `transactionRef` VARCHAR(120) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `payment_problem_reports_invoiceId_createdAt_idx`(`invoiceId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `maintenance_requests` (
    `id` VARCHAR(191) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `category` ENUM('PLUMBING_WATER', 'BATHROOM_FIXTURES', 'ELECTRICITY', 'AIR_CONDITIONING', 'DOOR_LOCKS', 'OTHER') NOT NULL,
    `title` VARCHAR(140) NOT NULL,
    `description` TEXT NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    `responseNote` VARCHAR(1000) NULL,
    `responderId` VARCHAR(64) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `maintenance_requests_tenancyId_status_createdAt_id_idx`(`tenancyId`, `status`, `createdAt`, `id`),
    INDEX `maintenance_requests_homeownerId_status_createdAt_id_idx`(`homeownerId`, `status`, `createdAt`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `maintenance_attachments` (
    `id` VARCHAR(191) NOT NULL,
    `requestId` VARCHAR(64) NOT NULL,
    `fileName` VARCHAR(200) NOT NULL,
    `mimeType` VARCHAR(80) NOT NULL,
    `storagePath` VARCHAR(300) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `maintenance_attachments_requestId_idx`(`requestId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agreements` (
    `id` VARCHAR(191) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `version` INTEGER NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `termsSummary` TEXT NOT NULL,
    `monthlyRentPaisa` BIGINT NOT NULL,
    `fixedServicePaisa` BIGINT NOT NULL,
    `securityDepositPaisa` BIGINT NOT NULL,
    `effectiveFrom` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `scheduledIncreasePaisa` BIGINT NULL,
    `scheduledIncreaseDate` DATETIME(3) NULL,
    `noticePeriodDays` INTEGER NOT NULL DEFAULT 30,
    `renewalRequestedAt` DATETIME(3) NULL,
    `renewalStatus` VARCHAR(32) NULL,
    `renewalResponseNote` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `agreements_tenancyId_version_idx`(`tenancyId`, `version`),
    UNIQUE INDEX `agreements_tenancyId_version_key`(`tenancyId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `move_out_settlements` (
    `id` VARCHAR(191) NOT NULL,
    `tenancyId` VARCHAR(64) NOT NULL,
    `moveOutDate` DATETIME(3) NOT NULL,
    `securityDepositPaisa` BIGINT NOT NULL,
    `advanceRentPaisa` BIGINT NOT NULL,
    `unpaidRentPaisa` BIGINT NOT NULL,
    `unpaidServicePaisa` BIGINT NOT NULL,
    `adjustmentPaisa` BIGINT NOT NULL DEFAULT 0,
    `adjustmentReason` VARCHAR(500) NULL,
    `netPayableByTenantPaisa` BIGINT NOT NULL,
    `netRefundToTenantPaisa` BIGINT NOT NULL,
    `finalizedById` VARCHAR(64) NOT NULL,
    `finalizedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `move_out_settlements_tenancyId_key`(`tenancyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(64) NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `targetType` VARCHAR(64) NOT NULL,
    `targetId` VARCHAR(64) NOT NULL,
    `reason` VARCHAR(500) NULL,
    `metadataJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `admin_audit_logs_actorId_createdAt_id_idx`(`actorId`, `createdAt`, `id`),
    INDEX `admin_audit_logs_targetType_targetId_createdAt_idx`(`targetType`, `targetId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cms_contents` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `sectionType` ENUM('PAGE', 'HERO', 'FEATURE', 'FAQ', 'ANNOUNCEMENT', 'NAVIGATION', 'FOOTER', 'CONTACT') NOT NULL,
    `language` ENUM('EN', 'BN') NOT NULL DEFAULT 'EN',
    `status` ENUM('DRAFT', 'PUBLISHED', 'UNPUBLISHED') NOT NULL DEFAULT 'DRAFT',
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `publishedVersion` INTEGER NULL,
    `publishedTitle` VARCHAR(200) NULL,
    `publishedBody` JSON NULL,
    `publishedImage` VARCHAR(500) NULL,
    `publishedAlt` VARCHAR(250) NULL,
    `publishedSeoTitle` VARCHAR(200) NULL,
    `publishedSeoDesc` VARCHAR(400) NULL,
    `draftTitle` VARCHAR(200) NOT NULL,
    `draftBody` JSON NOT NULL,
    `draftImage` VARCHAR(500) NULL,
    `draftAlt` VARCHAR(250) NULL,
    `draftSeoTitle` VARCHAR(200) NULL,
    `draftSeoDesc` VARCHAR(400) NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `cms_contents_sectionType_status_language_displayOrder_idx`(`sectionType`, `status`, `language`, `displayOrder`),
    UNIQUE INDEX `cms_contents_slug_language_key`(`slug`, `language`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cms_revisions` (
    `id` VARCHAR(191) NOT NULL,
    `contentId` VARCHAR(64) NOT NULL,
    `version` INTEGER NOT NULL,
    `action` VARCHAR(32) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `bodyJson` JSON NOT NULL,
    `editorId` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cms_revisions_contentId_version_idx`(`contentId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_templates` (
    `id` VARCHAR(191) NOT NULL,
    `templateKey` VARCHAR(80) NOT NULL,
    `channel` ENUM('EMAIL', 'SMS', 'WHATSAPP') NOT NULL,
    `language` ENUM('EN', 'BN') NOT NULL,
    `subject` VARCHAR(200) NULL,
    `body` TEXT NOT NULL,
    `updatedById` VARCHAR(64) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notification_templates_templateKey_channel_language_key`(`templateKey`, `channel`, `language`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `worker_jobs` (
    `id` VARCHAR(191) NOT NULL,
    `jobType` VARCHAR(64) NOT NULL,
    `occurrenceKey` VARCHAR(128) NOT NULL,
    `payloadJson` JSON NOT NULL,
    `status` ENUM('PENDING', 'LOCKED', 'COMPLETED', 'FAILED', 'AMBIGUOUS_RECONCILE') NOT NULL DEFAULT 'PENDING',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `maxAttempts` INTEGER NOT NULL DEFAULT 5,
    `nextRunAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lockedBy` VARCHAR(64) NULL,
    `lockedUntil` DATETIME(3) NULL,
    `lastError` VARCHAR(500) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `worker_jobs_occurrenceKey_key`(`occurrenceKey`),
    INDEX `worker_jobs_status_nextRunAt_id_idx`(`status`, `nextRunAt`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `worker_job_attempts` (
    `id` VARCHAR(191) NOT NULL,
    `jobId` VARCHAR(64) NOT NULL,
    `attemptNo` INTEGER NOT NULL,
    `workerId` VARCHAR(64) NOT NULL,
    `status` VARCHAR(32) NOT NULL,
    `errorDetail` VARCHAR(500) NULL,
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `finishedAt` DATETIME(3) NULL,

    INDEX `worker_job_attempts_jobId_attemptNo_idx`(`jobId`, `attemptNo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `import_batches` (
    `id` VARCHAR(191) NOT NULL,
    `homeownerId` VARCHAR(64) NOT NULL,
    `propertyId` VARCHAR(64) NOT NULL,
    `fileName` VARCHAR(200) NOT NULL,
    `totalRows` INTEGER NOT NULL,
    `validRows` INTEGER NOT NULL,
    `invalidRows` INTEGER NOT NULL,
    `committed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `import_batches_homeownerId_createdAt_idx`(`homeownerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `import_staging_rows` (
    `id` VARCHAR(191) NOT NULL,
    `batchId` VARCHAR(64) NOT NULL,
    `rowNumber` INTEGER NOT NULL,
    `normalizedKey` VARCHAR(120) NOT NULL,
    `payloadJson` JSON NOT NULL,
    `isValid` BOOLEAN NOT NULL,
    `errorMessage` VARCHAR(300) NULL,
    `committed` BOOLEAN NOT NULL DEFAULT false,

    INDEX `import_staging_rows_batchId_rowNumber_idx`(`batchId`, `rowNumber`),
    UNIQUE INDEX `import_staging_rows_batchId_normalizedKey_key`(`batchId`, `normalizedKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_configs` (
    `key` VARCHAR(80) NOT NULL,
    `valueJson` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `properties` ADD CONSTRAINT `properties_homeownerId_fkey` FOREIGN KEY (`homeownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `units` ADD CONSTRAINT `units_propertyId_fkey` FOREIGN KEY (`propertyId`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenancies` ADD CONSTRAINT `tenancies_unitId_fkey` FOREIGN KEY (`unitId`) REFERENCES `units`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenancies` ADD CONSTRAINT `tenancies_homeownerId_fkey` FOREIGN KEY (`homeownerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenancies` ADD CONSTRAINT `tenancies_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenant_invitations` ADD CONSTRAINT `tenant_invitations_unitId_fkey` FOREIGN KEY (`unitId`) REFERENCES `units`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenant_invitations` ADD CONSTRAINT `tenant_invitations_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tenant_invitations` ADD CONSTRAINT `tenant_invitations_homeownerId_fkey` FOREIGN KEY (`homeownerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_homeownerId_fkey` FOREIGN KEY (`homeownerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoice_lines` ADD CONSTRAINT `invoice_lines_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_attempts` ADD CONSTRAINT `payment_attempts_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_ledger` ADD CONSTRAINT `payment_ledger_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_allocations` ADD CONSTRAINT `payment_allocations_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `payment_ledger`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_allocations` ADD CONSTRAINT `payment_allocations_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_allocations` ADD CONSTRAINT `payment_allocations_invoiceLineId_fkey` FOREIGN KEY (`invoiceLineId`) REFERENCES `invoice_lines`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offline_payment_proofs` ADD CONSTRAINT `offline_payment_proofs_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `payment_ledger`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `autopay_mandates` ADD CONSTRAINT `autopay_mandates_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `promise_to_pay_plans` ADD CONSTRAINT `promise_to_pay_plans_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `promise_to_pay_plans` ADD CONSTRAINT `promise_to_pay_plans_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `promise_installments` ADD CONSTRAINT `promise_installments_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `promise_to_pay_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reminder_schedules` ADD CONSTRAINT `reminder_schedules_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reminder_links` ADD CONSTRAINT `reminder_links_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reminder_logs` ADD CONSTRAINT `reminder_logs_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reminder_logs` ADD CONSTRAINT `reminder_logs_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_problem_reports` ADD CONSTRAINT `payment_problem_reports_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `invoices`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance_requests` ADD CONSTRAINT `maintenance_requests_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance_requests` ADD CONSTRAINT `maintenance_requests_responderId_fkey` FOREIGN KEY (`responderId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance_attachments` ADD CONSTRAINT `maintenance_attachments_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `maintenance_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agreements` ADD CONSTRAINT `agreements_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `move_out_settlements` ADD CONSTRAINT `move_out_settlements_tenancyId_fkey` FOREIGN KEY (`tenancyId`) REFERENCES `tenancies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_audit_logs` ADD CONSTRAINT `admin_audit_logs_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cms_revisions` ADD CONSTRAINT `cms_revisions_contentId_fkey` FOREIGN KEY (`contentId`) REFERENCES `cms_contents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cms_revisions` ADD CONSTRAINT `cms_revisions_editorId_fkey` FOREIGN KEY (`editorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `worker_job_attempts` ADD CONSTRAINT `worker_job_attempts_jobId_fkey` FOREIGN KEY (`jobId`) REFERENCES `worker_jobs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `import_staging_rows` ADD CONSTRAINT `import_staging_rows_batchId_fkey` FOREIGN KEY (`batchId`) REFERENCES `import_batches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

