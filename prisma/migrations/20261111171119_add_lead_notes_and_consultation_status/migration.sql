-- DropIndex
DROP INDEX `ConsultationRequest_createdAt_idx` ON `consultationrequest`;

-- AlterTable
ALTER TABLE `consultationrequest` ADD COLUMN `note` TEXT NULL,
    ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'NEW';

-- AlterTable
ALTER TABLE `inquiry` ADD COLUMN `note` TEXT NULL;

-- AlterTable
ALTER TABLE `listingsubmission` ADD COLUMN `note` TEXT NULL;

-- AlterTable
ALTER TABLE `propertyrequest` ADD COLUMN `note` TEXT NULL;

-- CreateIndex
CREATE INDEX `ConsultationRequest_status_createdAt_idx` ON `ConsultationRequest`(`status`, `createdAt`);
