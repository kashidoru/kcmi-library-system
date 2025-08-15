-- AlterEnum
ALTER TABLE `lost_damaged_report` MODIFY COLUMN `resolutionType` ENUM('REPLACEMENT', 'FINE_SET', 'FINE_PAID', 'WAIVED', 'PARTIAL_PAYMENT');
