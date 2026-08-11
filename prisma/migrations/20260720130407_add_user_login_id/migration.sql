-- AlterTable
ALTER TABLE `User` ADD COLUMN `loginId` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `User_loginId_key` ON `User`(`loginId`);
