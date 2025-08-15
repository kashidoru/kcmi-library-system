-- Check if the table exists
SHOW TABLES LIKE 'lost_damaged_report';

-- Check table structure if it exists
DESCRIBE lost_damaged_report;

-- Check enum values for status column
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'school_library_db' 
AND TABLE_NAME = 'lost_damaged_report'
AND COLUMN_NAME = 'status';

-- Check enum values for resolutionType column
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'school_library_db' 
AND TABLE_NAME = 'lost_damaged_report'
AND COLUMN_NAME = 'resolutionType';
