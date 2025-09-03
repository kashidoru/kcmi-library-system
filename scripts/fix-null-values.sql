-- Fix NULL values in bookreservation table
-- This script updates existing NULL values to default values before making columns required

-- Update NULL priority values to default value 1
UPDATE bookreservation 
SET priority = 1 
WHERE priority IS NULL;

-- Update NULL notificationsSent values to default value 0
UPDATE bookreservation 
SET notificationsSent = 0 
WHERE notificationsSent IS NULL;

-- Verify the updates
SELECT 
    COUNT(*) as total_records,
    COUNT(priority) as priority_not_null,
    COUNT(notificationsSent) as notifications_not_null
FROM bookreservation;
