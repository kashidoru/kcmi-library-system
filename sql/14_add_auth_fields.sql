-- Add authentication fields to user table
ALTER TABLE `user` 
ADD COLUMN `passwordHash` VARCHAR(255) NULL,
ADD COLUMN `resetToken` VARCHAR(255) NULL,
ADD COLUMN `resetTokenExpiry` DATETIME NULL;

-- Update user_role enum to include ADMIN
-- First, we need to modify the enum type
-- This is MySQL specific syntax
ALTER TABLE `user` 
MODIFY COLUMN `role` ENUM('STUDENT', 'TEACHER', 'LIBRARIAN', 'ADMIN') NOT NULL;
