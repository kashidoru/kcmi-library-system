# Vercel Deployment Guide for Book Reservation System

## ⚠️ Important: Database Migration Required Before Deployment

The new Book Reservation System requires database schema changes. **These must be applied to your production database BEFORE deploying to Vercel.**

## 🔧 Pre-Deployment Steps

### 1. Run Database Migration Locally

```bash
# Run the safe migration script
node scripts/safe-reservation-migration.js
```

### 2. Verify Schema Changes

```bash
# Generate Prisma client with new schema
npx prisma generate

# Test build locally
npm run build
```

### 3. Deploy to Production Database

If you have direct access to your production database, run the migration script there too.

## 🚀 Vercel Deployment

### What Vercel Will Do:

- Install dependencies (`npm install`)
- Run postinstall script (`prisma generate`)
- Build the application (`next build`)

### What Vercel Will NOT Do:

- Run `prisma db push` (this prevents data loss warnings)
- Modify your production database schema

## 📋 Environment Variables Required

Make sure these are set in your Vercel project:

```env
DATABASE_URL=your_production_database_url
# ... other environment variables
```

## 🔍 Troubleshooting

### If you get "data loss" errors:

1. **Don't use `prisma db push`** - this causes the warnings
2. **Use the migration script instead**: `node scripts/safe-reservation-migration.js`
3. **Run migrations manually** on your production database before deploying

### If Prisma client generation fails:

1. Check that your `DATABASE_URL` is correct in Vercel
2. Ensure the database is accessible from Vercel's build environment
3. Verify the schema.prisma file is correct

## ✅ Post-Deployment Verification

After deployment, test the new reservation endpoints:

- `POST /api/mobile/users/[id]/books/[bookId]/reserve`
- `GET /api/mobile/users/[id]/reservations`
- `DELETE /api/mobile/users/[id]/reservations/[reservationId]`

## 🎯 Key Points

- **Database migrations happen BEFORE deployment, not during**
- **Vercel only generates Prisma client and builds the app**
- **No risk of data loss during deployment**
- **Schema changes are applied safely using the migration script**
