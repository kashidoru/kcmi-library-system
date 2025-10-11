-- AlterTable
ALTER TABLE `user` ADD COLUMN `passwordHash` VARCHAR(255) NULL,
    ADD COLUMN `resetToken` VARCHAR(255) NULL,
    ADD COLUMN `resetTokenExpiry` DATETIME(0) NULL;
