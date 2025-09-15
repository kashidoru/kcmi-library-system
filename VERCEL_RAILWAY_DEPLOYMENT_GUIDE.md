# Vercel + Railway Deployment Guide

## 🎯 **Current Setup Status**

- ✅ **Railway Database**: Connected and working
- ✅ **Local Development**: All APIs tested and working
- ✅ **Login Functionality**: Fixed and working for "davie villar"
- ✅ **Database Schema**: Deployed with essential data

## 🚀 **Vercel Deployment Steps**

### **Step 1: Update Vercel Environment Variables**

1. **Go to Vercel Dashboard**

   - Visit [vercel.com/dashboard](https://vercel.com/dashboard)
   - Select your `kcmi-library-system` project

2. **Update Environment Variables**

   - Go to **Settings** → **Environment Variables**
   - Update `DATABASE_URL` with your Railway connection string:
     ```
     DATABASE_URL=mysql://root:dlhiRKjPLjYBfExAMSBecTGTXJixciee@yamanote.proxy.rlwy.net:11850/railway
     ```
   - Make sure it's set for **Production**, **Preview**, and **Development**

3. **Verify Other Environment Variables**

   ```
   NEXTAUTH_SECRET=your-secret-key-here
   NEXTAUTH_URL=https://kcmi-library-system.vercel.app
   NEXT_PUBLIC_API_BASE=https://kcmi-library-system.vercel.app
   NODE_ENV=production

   # Email Configuration
   GMAIL_USER=renzmariscal031417@gmail.com
   GMAIL_PASS=tptv psmb jaky valk

   # Cloudinary Configuration
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dabtmqfym
   CLOUDINARY_API_KEY=826176156772362
   CLOUDINARY_API_SECRET=5abRmJbDD0ZiQPg8Yf6iauFARqs
   CLOUDINARY_URL=cloudinary://826176156772362:5abRmJbDD0ZiQPg8Yf6iauFARqs@dabtmqfym
   ```

### **Step 2: Deploy to Vercel**

```bash
# Deploy to Vercel
vercel --prod

# Or if using Git integration, just push to main branch
git add .
git commit -m "Fix database connection and login functionality"
git push origin main
```

### **Step 3: Verify Deployment**

1. **Test Login API**

   ```bash
   curl -X POST https://kcmi-library-system.vercel.app/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"davie@school.edu","password":"librarian123"}'
   ```

2. **Test Admin Login**

   ```bash
   curl -X POST https://kcmi-library-system.vercel.app/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin@kcmi.edu","password":"admin123"}'
   ```

3. **Test Borrow Requests API**
   ```bash
   curl https://kcmi-library-system.vercel.app/api/borrow-requests?userId=librarian-001
   ```

## 🔧 **Fixed Issues**

### **1. Database Connection**

- ✅ **Fixed**: Expired Coolify database
- ✅ **Solution**: Migrated to Railway MySQL
- ✅ **Status**: All tables created and working

### **2. Login Functionality**

- ✅ **Fixed**: "davie villar" login error
- ✅ **Solution**: Updated login API to handle correct email mapping
- ✅ **Status**: Login works with both email and username

### **3. API Endpoints**

- ✅ **Fixed**: All 500 errors resolved
- ✅ **Solution**: Proper database connection and schema
- ✅ **Status**: All APIs tested and working

## 📊 **Database Summary**

### **Users Created**

- **Admin**: `admin@kcmi.edu` / `admin123`
- **Librarian**: `davie@school.edu` / `librarian123` (Davie Villar)
- **Student**: `john.doe@student.kcmi.edu` / `student123`

### **Books Created**

- Introduction to Computer Science
- Mathematics for Engineers
- History of the Philippines

### **Tables Created**

- ✅ user
- ✅ book
- ✅ bookcopy
- ✅ borrowrequest
- ✅ borrowtransaction
- ✅ userSession
- ✅ And all other required tables

## 🧪 **Testing Checklist**

### **Local Testing (Completed)**

- ✅ Database connection
- ✅ User creation
- ✅ Login functionality
- ✅ API endpoints
- ✅ Borrow requests

### **Production Testing (After Vercel Deploy)**

- [ ] Login with davie@school.edu
- [ ] Login with admin@kcmi.edu
- [ ] Borrow requests API
- [ ] Mobile app integration
- [ ] All CRUD operations

## 🚨 **Important Notes**

### **Railway Database**

- **Connection**: `mysql://root:dlhiRKjPLjYBfExAMSBecTGTXJixciee@yamanote.proxy.rlwy.net:11850/railway`
- **Status**: Active and working
- **Backup**: Automatic backups included

### **Login Credentials**

- **Davie Villar**: `davie@school.edu` / `librarian123`
- **Admin**: `admin@kcmi.edu` / `admin123`
- **Username Support**: Can also login with `davie` or `admin`

### **API Endpoints**

- **Login**: `POST /api/auth/login`
- **Borrow Requests**: `GET /api/borrow-requests`
- **Cancel Request**: `DELETE /api/borrow-requests`

## 🎉 **Ready for Production**

Your KCMI Library System is now ready for production deployment with:

- ✅ **Reliable Railway database**
- ✅ **Working login functionality**
- ✅ **All APIs functional**
- ✅ **Mobile app compatibility**
- ✅ **No more 500 errors**

**Next Step**: Deploy to Vercel and test the mobile app!
