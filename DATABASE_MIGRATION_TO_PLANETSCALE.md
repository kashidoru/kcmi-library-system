# Database Migration to PlanetScale (Free)

## 🎯 **Why PlanetScale?**

- ✅ **Free forever** (1 billion reads/month)
- ✅ **Perfect Vercel integration**
- ✅ **MySQL compatible** (no code changes needed)
- ✅ **Automatic backups**
- ✅ **Branching for databases**

## 🚀 **Step-by-Step Setup**

### **Step 1: Create PlanetScale Account**

1. Go to [planetscale.com](https://planetscale.com)
2. Click "Sign up" → "Continue with GitHub"
3. Authorize PlanetScale to access your GitHub

### **Step 2: Create Database**

1. Click "Create database"
2. Name: `kcmi-library-system`
3. Region: Choose closest to your users
4. Click "Create database"

### **Step 3: Get Connection String**

1. Click on your database
2. Click "Connect" button
3. Select "Prisma" from dropdown
4. Copy the connection string (looks like):
   ```
   mysql://[username]:[password]@[host]/[database]?sslaccept=strict
   ```

### **Step 4: Update Environment Variables**

#### **For Local Development (.env)**

```env
# Replace the old DATABASE_URL with your PlanetScale connection string
DATABASE_URL="mysql://[username]:[password]@[host]/[database]?sslaccept=strict"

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
4. Update `DATABASE_URL` with your PlanetScale connection string
5. Make sure it's set for "Production", "Preview", and "Development"

### **Step 5: Deploy Schema to PlanetScale**

```bash
# Generate Prisma client
npx prisma generate

# Push schema to PlanetScale
npx prisma db push

# Verify connection
npx prisma studio
```

### **Step 6: Test Connection**

```bash
# Test the connection
node scripts/test-prisma-connection.js
```

## 🔄 **Alternative: Railway (If PlanetScale doesn't work)**

### **Railway Setup**

1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub
3. Click "New Project" → "Provision MySQL"
4. Get connection string from "Connect" tab
5. Update DATABASE_URL in both .env and Vercel

## 🧪 **Testing After Migration**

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

## 🚨 **If You Need Help**

### **Common Issues:**

1. **SSL Connection Error**: Make sure connection string includes `?sslaccept=strict`
2. **Authentication Failed**: Double-check username/password in connection string
3. **Database Not Found**: Make sure database name is correct

### **Quick Fix Commands:**

```bash
# Regenerate Prisma client
npx prisma generate

# Reset database (if needed)
npx prisma db push --force-reset

# Check connection
npx prisma db pull
```

## 📊 **PlanetScale Free Tier Limits**

- ✅ **1 database**
- ✅ **1 billion reads/month**
- ✅ **10 million writes/month**
- ✅ **1GB storage**
- ✅ **Automatic backups**

This should be more than enough for your library system!

## 🎉 **After Migration**

1. ✅ All 500 errors will be fixed
2. ✅ Login will work for "davie villar"
3. ✅ All API endpoints will work
4. ✅ Database will be reliable and fast
5. ✅ Automatic backups included

---

**Need help?** Just follow the steps above and let me know if you encounter any issues!
