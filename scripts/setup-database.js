#!/usr/bin/env node

const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

console.log('🚀 Setting up School Library Management System Database...\n')

// Check if .env file exists
const envPath = path.join(process.cwd(), '.env')
if (!fs.existsSync(envPath)) {
  console.log('📝 Creating .env file...')
  const envContent = `# Database Configuration
# IMPORTANT: Update these values with your actual MySQL credentials
# Format: mysql://username:password@localhost:3306/database_name
DATABASE_URL="mysql://root:@localhost:3306/school_library_db"

# Next.js Configuration
NEXTAUTH_SECRET="your-secret-key-here-change-this-in-production"
NEXTAUTH_URL="http://localhost:3000"

# Application Configuration
NODE_ENV="development"
`
  fs.writeFileSync(envPath, envContent)
  console.log('✅ .env file created successfully!')
  console.log('⚠️  IMPORTANT: Please update the DATABASE_URL with your actual MySQL credentials')
  console.log('   Current format: mysql://root:@localhost:3306/school_library_db')
  console.log('   - Replace "root" with your MySQL username')
  console.log('   - Add your password after the colon (e.g., mysql://root:mypassword@localhost:3306/school_library_db)')
  console.log('   - If no password, keep it as is: mysql://root:@localhost:3306/school_library_db\n')
} else {
  console.log('✅ .env file already exists')
  console.log('⚠️  Please verify your DATABASE_URL in the .env file is correct\n')
}

// Check if Prisma is installed
try {
  require('@prisma/client')
  console.log('✅ Prisma client found')
} catch (error) {
  console.log('📦 Installing Prisma...')
  execSync('npm install @prisma/client prisma', { stdio: 'inherit' })
}

// Generate Prisma client
console.log('🔧 Generating Prisma client...')
try {
  execSync('npx prisma generate', { stdio: 'inherit' })
  console.log('✅ Prisma client generated successfully')
} catch (error) {
  console.log('❌ Failed to generate Prisma client')
  console.log('Please make sure your database is running and accessible')
  process.exit(1)
}

// Push schema to database
console.log('🗄️  Pushing schema to database...')
try {
  execSync('npx prisma db push', { stdio: 'inherit' })
  console.log('✅ Database schema pushed successfully')
} catch (error) {
  console.log('❌ Failed to push schema to database')
  console.log('\n🔧 Troubleshooting Steps:')
  console.log('1. Make sure MySQL is running:')
  console.log('   - Windows: Check Services app for "MySQL" service')
  console.log('   - macOS: brew services list | grep mysql')
  console.log('   - Linux: sudo systemctl status mysql')
  console.log('\n2. Verify your MySQL credentials:')
  console.log('   - Check your .env file DATABASE_URL')
  console.log('   - Test connection: mysql -u root -p')
  console.log('\n3. Create the database if it doesn\'t exist:')
  console.log('   - Connect to MySQL: mysql -u root -p')
  console.log('   - Create database: CREATE DATABASE school_library_db;')
  console.log('   - Exit: EXIT;')
  console.log('\n4. Common DATABASE_URL formats:')
  console.log('   - No password: mysql://root:@localhost:3306/school_library_db')
  console.log('   - With password: mysql://root:yourpassword@localhost:3306/school_library_db')
  console.log('   - Different user: mysql://youruser:yourpassword@localhost:3306/school_library_db')
  process.exit(1)
}

console.log('\n🎉 Database setup completed successfully!')
console.log('\n📋 Next steps:')
console.log('1. Start the development server: npm run dev')
console.log('2. Open http://localhost:3000 in your browser')
console.log('3. Use the demo credentials to log in:')
console.log('   - Admin: admin@school.edu / admin123')
console.log('   - Librarian: librarian@school.edu / librarian123')
console.log('   - Teacher: teacher@school.edu / teacher123')
console.log('   - Student: student@school.edu / student123')
console.log('\n🔧 To view your database: npx prisma studio')
