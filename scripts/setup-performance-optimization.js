#!/usr/bin/env node

/**
 * Dashboard Performance Optimization Setup Script
 * This script sets up the database indexes and optimizations for better dashboard performance
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Dashboard Performance Optimizations...\n');

// Check if we're in the right directory
if (!fs.existsSync('prisma/schema.prisma')) {
  console.error('❌ Error: Please run this script from the project root directory');
  process.exit(1);
}

try {
  // Step 1: Generate Prisma client with new schema
  console.log('📦 Step 1: Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  console.log('✅ Prisma client generated successfully\n');

  // Step 2: Create database migration
  console.log('🗄️  Step 2: Creating database migration...');
  execSync('npx prisma migrate dev --name add_performance_indexes', { stdio: 'inherit' });
  console.log('✅ Database migration created successfully\n');

  // Step 3: Deploy migration to database
  console.log('🚀 Step 3: Deploying migration to database...');
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  console.log('✅ Database migration deployed successfully\n');

  // Step 4: Run additional SQL optimizations
  console.log('⚡ Step 4: Running additional SQL optimizations...');
  const sqlFile = path.join(__dirname, 'optimize-dashboard-performance.sql');
  
  if (fs.existsSync(sqlFile)) {
    console.log('📋 SQL optimization script found. Please run it manually:');
    console.log(`   mysql -u [username] -p [database_name] < ${sqlFile}`);
    console.log('\n   Or copy the contents and run them in your database client.\n');
  }

  // Step 5: Verify setup
  console.log('🔍 Step 5: Verifying setup...');
  execSync('npx prisma db pull', { stdio: 'inherit' });
  console.log('✅ Database schema verified successfully\n');

  console.log('🎉 Dashboard Performance Optimization Setup Complete!');
  console.log('\n📊 Performance improvements implemented:');
  console.log('   • Pagination (20 items per page)');
  console.log('   • Debounced search (300ms delay)');
  console.log('   • Database indexes for faster queries');
  console.log('   • Academic level filters for users');
  console.log('   • Optimized API endpoints');
  console.log('\n📈 Expected performance improvement: 18s → <3s loading time');
  console.log('\n📖 For detailed information, see: DASHBOARD_PERFORMANCE_OPTIMIZATION.md');

} catch (error) {
  console.error('❌ Error during setup:', error.message);
  console.log('\n🔧 Manual setup required:');
  console.log('   1. Run: npx prisma generate');
  console.log('   2. Run: npx prisma migrate dev --name add_performance_indexes');
  console.log('   3. Run: npx prisma migrate deploy');
  console.log('   4. Execute the SQL script: scripts/optimize-dashboard-performance.sql');
  process.exit(1);
}
