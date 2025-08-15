# Database Migration Guide: Local to Coolify

## 📊 **Data Export Summary**

Your local database has been successfully exported with:

- **18 users** (students, teachers, librarians, admins)
- **4 books** with complete metadata
- **16 book copies** with conditions and status
- **10 borrow transactions** (active and historical)
- **5 fines** with payment status
- **4 book requests** (pending and processed)
- **3 book reservations** (active and expired)
- **1 condition change** record
- **3 lost/damaged reports**
- **0 transaction logs**

## 🚀 **Migration Steps**

### **Step 1: Deploy to Vercel First**

1. Go to [Vercel](https://vercel.com/new?teamSlug=kashidoru13-5603s-projects)
2. Import your GitHub repository
3. Configure with Coolify database URL
4. Deploy the application

### **Step 2: Run Database Migrations**

Once Vercel is deployed, the database schema will be created automatically via Prisma migrations.

### **Step 3: Import Your Data**

After the schema is created, you can import your data:

#### **Option A: Using the Import Script (Recommended)**

1. **Change your local `.env`** to point to Coolify:

   ```env
   DATABASE_URL="mysql://root:password@coolify-host:3306/default"
   ```

2. **Run the import script**:
   ```bash
   node scripts/import-data.js
   ```

#### **Option B: Manual Import via Coolify Terminal**

1. Go to your Coolify project
2. Click **"Terminal"** in the left sidebar
3. Connect to MySQL and run SQL commands

## 🔧 **Environment Variables for Vercel**

### **Required Variables**

```env
DATABASE_URL=mysql://root:password@coolify-host:3306/default
NEXTAUTH_SECRET=your-secret-key-here
```

### **Optional Variables**

```env
NEXTAUTH_URL=https://your-vercel-app.vercel.app
```

## 📋 **Verification Checklist**

After migration, verify:

- [ ] All users can log in
- [ ] Books and copies are visible
- [ ] Borrow transactions are intact
- [ ] Fines are properly calculated
- [ ] QR codes work correctly
- [ ] Reports and analytics function

## ⚠️ **Important Notes**

1. **Database Name**: Coolify uses `default` as the database name (not `school_library_db`)
2. **Connection**: Use the Coolify MySQL URL (internal) for production
3. **Backup**: Keep your `database-export.json` file as a backup
4. **Testing**: Test thoroughly before going live

## 🆘 **Troubleshooting**

### **If Import Fails**

1. Check database connection
2. Verify schema matches
3. Run `npx prisma db push` to sync schema
4. Try importing in smaller batches

### **If Data is Missing**

1. Check foreign key constraints
2. Verify all related records exist
3. Check for data type mismatches

## 📞 **Support**

If you encounter issues during migration, refer to:

- Prisma documentation
- Coolify documentation
- Vercel deployment logs

---

**Next Step**: Deploy to Vercel and then run the import script! 🚀
