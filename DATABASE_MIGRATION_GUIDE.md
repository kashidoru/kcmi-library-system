# 🗄️ Database Migration Guide - Enhanced Shelf Location System

## 🚨 **Current Issue**

The OPAC and Book modules are showing 500 errors because the new database fields (`shelfLocationPrefix`, `courseProgram`, `isBorrowable`) don't exist in the database yet. The schema has been updated, but the database needs to be migrated.

## 🔧 **Solution Steps**

### **Step 1: Run Database Migration**

The migration script `sql/15_add_shelf_location_fields.sql` needs to be executed on your database:

```sql
-- Add new fields for enhanced shelf location system
-- Based on Kings College of Marbel library catalog structure

ALTER TABLE book
ADD COLUMN shelfLocationPrefix VARCHAR(20) DEFAULT 'Fi' COMMENT 'Shelf location prefix: Fi, Fi/HS, Fi/E, Fi/K, Fi/senH',
ADD COLUMN courseProgram VARCHAR(50) NULL COMMENT 'Course program: BEED, BSED, etc.',
ADD COLUMN isBorrowable BOOLEAN DEFAULT TRUE COMMENT 'Whether book can be borrowed (false for reference/periodicals)';

-- Add indexes for better performance
CREATE INDEX idx_book_shelf_location_prefix ON book(shelfLocationPrefix);
CREATE INDEX idx_book_course_program ON book(courseProgram);
CREATE INDEX idx_book_is_borrowable ON book(isBorrowable);

-- Update existing books to have proper shelf location prefix
-- This assumes existing books are in the main collection (Fi)
UPDATE book SET shelfLocationPrefix = 'Fi' WHERE shelfLocationPrefix IS NULL;

-- Update existing books to be borrowable by default
UPDATE book SET isBorrowable = TRUE WHERE isBorrowable IS NULL;
```

### **Step 2: Test Database Schema**

After running the migration, test if the new fields exist by calling the test endpoint:

```bash
# Test the schema endpoint
curl http://localhost:3000/api/test-schema
```

Expected response:

```json
{
  "success": true,
  "message": "Schema check completed",
  "testBook": {
    "id": "...",
    "title": "...",
    "shelfLocationPrefix": "Fi",
    "courseProgram": null,
    "isBorrowable": true
  },
  "schema": {
    "hasShelfLocationPrefix": true,
    "hasCourseProgram": true,
    "hasIsBorrowable": true
  }
}
```

### **Step 3: Re-enable Enhanced Features**

Once the database is migrated, you can re-enable the enhanced filtering in the search API by uncommenting these lines in `src/app/api/books/search/route.ts`:

```typescript
// Uncomment these lines after database migration
if (parsedFilters.shelfLocation && parsedFilters.shelfLocation !== "all") {
  whereClause.shelfLocationPrefix = parsedFilters.shelfLocation;
}

if (parsedFilters.courseProgram && parsedFilters.courseProgram !== "all") {
  whereClause.courseProgram = parsedFilters.courseProgram;
}

if (parsedFilters.borrowable && parsedFilters.borrowable !== "all") {
  whereClause.isBorrowable = parsedFilters.borrowable === "true";
}
```

And update the book transformation to use actual database values:

```typescript
// Replace default values with actual database values
shelfLocationPrefix: (book as any).shelfLocationPrefix || 'Fi',
courseProgram: (book as any).courseProgram || null,
isBorrowable: (book as any).isBorrowable !== false
```

## 🗄️ **Database Migration Methods**

### **Method 1: Direct SQL Execution**

1. Connect to your MySQL database
2. Execute the migration script:
   ```bash
   mysql -u username -p database_name < sql/15_add_shelf_location_fields.sql
   ```

### **Method 2: Prisma Migration (Recommended)**

1. Generate a new migration:

   ```bash
   npx prisma migrate dev --name add_shelf_location_fields
   ```

2. Apply the migration:

   ```bash
   npx prisma migrate deploy
   ```

3. Update Prisma client:
   ```bash
   npx prisma generate
   ```

### **Method 3: Manual Database Update**

If you prefer to run the SQL manually:

1. Connect to your database management tool (phpMyAdmin, MySQL Workbench, etc.)
2. Run each ALTER TABLE statement individually
3. Verify the changes with:
   ```sql
   DESCRIBE book;
   ```

## 🧪 **Testing After Migration**

### **1. Test Schema Endpoint**

```bash
curl http://localhost:3000/api/test-schema
```

### **2. Test Search API**

```bash
curl "http://localhost:3000/api/books/search?q=test&page=1&limit=5"
```

### **3. Test Archived Books API**

```bash
curl "http://localhost:3000/api/books/archived"
```

### **4. Test OPAC Module**

1. Navigate to the OPAC module in your application
2. Verify that books load without 500 errors
3. Test the shelf location navigation system

## 🔄 **Rollback Plan**

If something goes wrong, you can rollback the changes:

```sql
-- Remove the new fields
ALTER TABLE book
DROP COLUMN shelfLocationPrefix,
DROP COLUMN courseProgram,
DROP COLUMN isBorrowable;

-- Remove indexes
DROP INDEX idx_book_shelf_location_prefix ON book;
DROP INDEX idx_book_course_program ON book;
DROP INDEX idx_book_is_borrowable ON book;
```

## 📊 **Expected Results After Migration**

### **Database Schema**

- ✅ `book` table has new columns
- ✅ Default values are set for existing books
- ✅ Indexes are created for performance

### **API Endpoints**

- ✅ `/api/books/search` returns books without 500 errors
- ✅ `/api/books/archived` returns archived books without 500 errors
- ✅ New fields are included in API responses

### **Frontend Modules**

- ✅ OPAC module loads books successfully
- ✅ Book inventory shows enhanced information
- ✅ Shelf location navigation works properly

## 🚀 **Next Steps After Migration**

1. **Re-enable Enhanced Filtering**: Uncomment the filter code in search API
2. **Test Complete Workflow**: Verify all modules work correctly
3. **Update Frontend**: Ensure frontend components handle new fields
4. **Monitor Performance**: Check if new indexes improve query performance

## 📞 **Troubleshooting**

### **Common Issues**

1. **Migration Fails**: Check database permissions and connection
2. **Fields Still Missing**: Verify migration script execution
3. **API Still Errors**: Check if Prisma client needs regeneration
4. **Performance Issues**: Verify indexes were created properly

### **Debug Commands**

```bash
# Check database connection
npx prisma db pull

# Verify schema
npx prisma format

# Test database connection
npx prisma db seed

# Regenerate client
npx prisma generate
```

---

## 🎯 **Success Criteria**

The migration is successful when:

- ✅ All API endpoints return 200 status codes
- ✅ OPAC module displays books without errors
- ✅ Book inventory shows enhanced information
- ✅ New fields are accessible in database queries
- ✅ Application builds and runs without errors

Once these criteria are met, the enhanced shelf location system will be fully functional! 🎉
