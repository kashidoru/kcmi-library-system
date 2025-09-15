# Railway Database Setup Guide for KCMI Library System

## 🚀 **Why Railway?**

- ✅ **$5 free credit monthly** (usually enough for small apps)
- ✅ **Easy MySQL setup**
- ✅ **Great Vercel integration**
- ✅ **Reliable and fast**
- ✅ **Simple deployment**

## 📋 **Step-by-Step Railway Setup**

### **Step 1: Create Railway Account**

1. Go to [railway.app](https://railway.app)
2. Click "Login" → "Continue with GitHub"
3. Authorize Railway to access your GitHub

### **Step 2: Create New Project**

1. Click "New Project"
2. Select "Provision MySQL" from the template gallery
3. Wait for MySQL to be provisioned (takes 1-2 minutes)

### **Step 3: Get Connection String**

1. Click on your MySQL service
2. Go to "Connect" tab
3. Copy the "MySQL Connection URL" (looks like):
   ```
   mysql://root:[password]@[host]:[port]/railway
   ```

### **Step 4: Update Environment Variables**

#### **For Local Development (.env)**

```env
# Replace the old DATABASE_URL with your Railway connection string
DATABASE_URL="mysql://root:[password]@[host]:[port]/railway"

# Keep other variables the same
NEXTAUTH_SECRET="your-secret-key-here-change-this-in-production"
NEXTAUTH_URL="https://kcmi-library-system.vercel.app"
NEXT_PUBLIC_API_BASE=https://kcmi-library-system.vercel.app
NODE_ENV="development"

# Email Configuration (Gmail)
GMAIL_USER="renzmariscal031417@gmail.com"
GMAIL_PASS="tptv psmb jaky valk"

# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dabtmqfym
CLOUDINARY_API_KEY=826176156772362
CLOUDINARY_API_SECRET=5abRmJbDD0ZiQPg8Yf6iauFARqs
CLOUDINARY_URL=cloudinary://826176156772362:5abRmJbDD0ZiQPg8Yf6iauFARqs@dabtmqfym
```

#### **For Vercel Production**

1. Go to your Vercel dashboard
2. Select your project
3. Go to "Settings" → "Environment Variables"
4. Update `DATABASE_URL` with your Railway connection string
5. Make sure it's set for "Production", "Preview", and "Development"

### **Step 5: Deploy Schema to Railway**

```bash
# Generate Prisma client
npx prisma generate

# Push schema to Railway database
npx prisma db push

# Verify connection
npx prisma studio
```

### **Step 6: Test Connection**

```bash
# Test the connection
node scripts/test-prisma-connection.js
```

## 🔧 **Railway Configuration Tips**

### **Database Settings**

- **Database Name**: `railway` (default)
- **Username**: `root` (default)
- **Password**: Auto-generated (copy from Railway dashboard)
- **Host**: Auto-generated (copy from Railway dashboard)
- **Port**: Usually `3306`

### **Connection String Format**

```
mysql://root:[PASSWORD]@[HOST]:[PORT]/railway
```

## 🧪 **Testing After Setup**

### **Test 1: Database Connection**

```bash
node scripts/test-prisma-connection.js
```

### **Test 2: Login Functionality**

1. Start your app: `npm run dev`
2. Try logging in with existing credentials
3. Check if "davie villar" can login

### **Test 3: API Endpoints**

```bash
# Test user API
curl http://localhost:3000/api/users?type=student

# Test login API
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"davie@school.edu","password":"librarian123"}'
```

## 🚨 **Troubleshooting**

### **Common Issues:**

1. **Connection Refused**: Check if Railway MySQL is running
2. **Authentication Failed**: Verify password in connection string
3. **Database Not Found**: Make sure database name is `railway`

### **Quick Fix Commands:**

```bash
# Regenerate Prisma client
npx prisma generate

# Reset database (if needed)
npx prisma db push --force-reset

# Check connection
npx prisma db pull
```

## 💰 **Railway Pricing**

- **Free Tier**: $5 credit monthly
- **MySQL**: ~$0.50-1.00/month for small apps
- **Usually free** for development and small production apps

## 🎉 **After Setup**

1. ✅ All 500 errors will be fixed
2. ✅ Login will work for "davie villar"
3. ✅ All API endpoints will work
4. ✅ Database will be reliable and fast
5. ✅ Automatic backups included

## 📊 **Railway vs Other Options**

| Feature            | Railway  | PlanetScale | Neon            |
| ------------------ | -------- | ----------- | --------------- |
| Free Tier          | $5/month | 1B reads    | 3GB storage     |
| MySQL              | ✅       | ✅          | ❌ (PostgreSQL) |
| Setup              | Easy     | Easy        | Easy            |
| Vercel Integration | ✅       | ✅          | ✅              |

---

**Ready to proceed?** Follow the steps above and let me know when you have your Railway connection string!
