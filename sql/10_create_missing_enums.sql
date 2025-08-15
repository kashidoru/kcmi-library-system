-- Create missing enum types for BorrowTransaction table
-- This script adds the enum types that are referenced by the Prisma schema

-- Create enum for borrowtransaction_status if it doesn't exist
-- Note: MySQL doesn't support CREATE TYPE, so we'll use the ENUM directly in the ALTER TABLE

-- Create enum for borrowtransaction_initialCondition if it doesn't exist
-- Note: This should already exist from the original table creation, but adding for completeness

-- Create enum for borrowtransaction_returnCondition if it doesn't exist
-- Note: This should already exist from the original table creation, but adding for completeness

-- The enums are defined directly in the ALTER TABLE statements in the previous script
-- This file is for reference and documentation purposes
