# 🚀 KCMI Library System Deployment Guide

## 📋 **Prerequisites**
- GitHub account: [https://github.com/new](https://github.com/new)
- Vercel account: [https://vercel.com/new?teamSlug=kashidoru13-5603s-projects](https://vercel.com/new?teamSlug=kashidoru13-5603s-projects)
- Coolify access: [https://coolify.koronadal-library.site/projects](https://coolify.koronadal-library.site/projects)

## 🎯 **Step 1: Create GitHub Repository**

### 1.1 Go to GitHub
- Visit: [https://github.com/new](https://github.com/new)
- Sign in with your GitHub account

### 1.2 Create New Repository
- **Repository name**: `kcmi-library-system`
- **Description**: `KCMI Library Management System - A comprehensive library management solution`
- **Visibility**: Public (or Private if preferred)
- **Initialize with**: ❌ Don't initialize (we already have files)

### 1.3 Push Your Code
After creating the repository, GitHub will show you commands. Use these:

```bash
# Add the remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/kcmi-library-system.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## 🎯 **Step 2: Deploy to Vercel**

### 2.1 Go to Vercel
- Visit: [https://vercel.com/new?teamSlug=kashidoru13-5603s-projects](https://vercel.com/new?teamSlug=kashidoru13-5603s-projects)
- Sign in with your GitHub account

### 2.2 Import Repository
- Click **"Import Git Repository"**
- Select your `kcmi-library-system` repository
- Click **"Import"**

### 2.3 Configure Project
- **Project Name**: `kcmi-library-system` (or your preferred name)
- **Framework Preset**: Next.js (should auto-detect)
- **Root Directory**: `./` (leave as default)
- **Build Command**: `npm run build` (should auto-detect)
- **Output Directory**: `.next` (should auto-detect)
- **Install Command**: `npm install` (should auto-detect)

### 2.4 Environment Variables
Add these environment variables in Vercel:

```
DATABASE_URL=your_production_database_url
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=https://your-vercel-domain.vercel.app
```

### 2.5 Deploy
- Click **"Deploy"**
- Wait for the build to complete
- Your app will be available at: `https://your-project-name.vercel.app`

## 🎯 **Step 3: Connect Database via Coolify**

### 3.1 Access Coolify
- Visit: [https://coolify.koronadal-library.site/projects](https://coolify.koronadal-library.site/projects)
- Sign in with your credentials

### 3.2 Create Database Service
1. Click **"New Service"** or **"Add Service"**
2. Select **"Database"** or **"MySQL"**
3. Configure:
   - **Service Name**: `kcmi-library-db`
   - **Database Type**: MySQL
   - **Version**: 8.0 (or latest)
   - **Root Password**: Set a strong password
   - **Database Name**: `kcmi_library`

### 3.3 Get Database Connection Details
After creating the database, note down:
- **Host**: (provided by Coolify)
- **Port**: 3306 (usually)
- **Database Name**: `kcmi_library`
- **Username**: `root` (or as configured)
- **Password**: (the one you set)

### 3.4 Update Vercel Environment Variables
Go back to Vercel and update the `DATABASE_URL`:

```
DATABASE_URL=mysql://username:password@host:port/kcmi_library
```

### 3.5 Run Database Migrations
You can run migrations via Vercel's CLI or add a build script:

```bash
# Install Vercel CLI
npm i -g vercel

# Run migrations
vercel env pull .env.local
npx prisma db push
```

## 🔧 **Step 4: Configure Production Settings**

### 4.1 Update Email Configuration
Update your email settings in Vercel environment variables:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### 4.2 Update Next.js Config
Make sure your `next.config.js` is production-ready:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: false, // Enable for production
  },
  eslint: {
    ignoreDuringBuilds: false, // Enable for production
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
}

module.exports = nextConfig
```

## 🧪 **Step 5: Test Your Deployment**

### 5.1 Test the Application
1. Visit your Vercel URL
2. Test the login functionality
3. Test all major features
4. Check database connectivity

### 5.2 Monitor Logs
- Check Vercel function logs for any errors
- Monitor database connections
- Verify email functionality

## 🔒 **Step 6: Security & Performance**

### 6.1 Security Checklist
- [ ] Environment variables are set
- [ ] Database is properly secured
- [ ] HTTPS is enabled (automatic with Vercel)
- [ ] Authentication is working
- [ ] API routes are protected

### 6.2 Performance Optimization
- [ ] Images are optimized
- [ ] Code splitting is working
- [ ] Database queries are efficient
- [ ] Caching is configured

## 📞 **Support & Troubleshooting**

### Common Issues:
1. **Database Connection**: Check DATABASE_URL format
2. **Build Errors**: Check TypeScript and ESLint errors
3. **Environment Variables**: Ensure all are set in Vercel
4. **Email Issues**: Verify SMTP settings

### Useful Commands:
```bash
# Check build locally
npm run build

# Test production build
npm start

# Check database connection
npx prisma db push

# View Vercel logs
vercel logs
```

## 🎉 **Success!**

Once completed, your KCMI Library System will be:
- ✅ **Live on Vercel**: `https://your-app.vercel.app`
- ✅ **Database Connected**: Via Coolify
- ✅ **Email Working**: For OTP and notifications
- ✅ **Fully Functional**: All features working

## 📝 **Next Steps**

1. **Custom Domain**: Add your custom domain in Vercel
2. **Monitoring**: Set up monitoring and alerts
3. **Backup**: Configure database backups in Coolify
4. **SSL**: Ensure SSL certificates are active
5. **Documentation**: Update user documentation

---

**Need Help?** Check the logs in Vercel dashboard or contact support.
