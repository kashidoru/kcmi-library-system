#!/usr/bin/env node

const mysql = require('mysql2/promise')
const fs = require('fs')
const path = require('path')

async function testMySQLConnection() {
  console.log('🔍 Testing MySQL Connection...\n')

  // Read .env file
  const envPath = path.join(process.cwd(), '.env')
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env file not found!')
    console.log('Please run: npm run setup')
    return
  }

  const envContent = fs.readFileSync(envPath, 'utf8')
  const databaseUrlMatch = envContent.match(/DATABASE_URL="([^"]+)"/)
  
  if (!databaseUrlMatch) {
    console.log('❌ DATABASE_URL not found in .env file!')
    return
  }

  const databaseUrl = databaseUrlMatch[1]
  console.log('📋 Database URL:', databaseUrl)

  // Parse the DATABASE_URL
  const urlMatch = databaseUrl.match(/mysql:\/\/([^:]+):([^@]*)@([^:]+):(\d+)\/(.+)/)
  
  if (!urlMatch) {
    console.log('❌ Invalid DATABASE_URL format!')
    console.log('Expected format: mysql://username:password@host:port/database')
    return
  }

  const [, username, password, host, port, database] = urlMatch

  console.log('🔑 Connection details:')
  console.log('  Username:', username)
  console.log('  Password:', password ? '***' : '(none)')
  console.log('  Host:', host)
  console.log('  Port:', port)
  console.log('  Database:', database)
  console.log('')

  try {
    // Test connection
    console.log('🔌 Attempting to connect...')
    const connection = await mysql.createConnection({
      host,
      port: parseInt(port),
      user: username,
      password: password || undefined,
      database
    })

    console.log('✅ Successfully connected to MySQL!')

    // Test if database exists
    const [rows] = await connection.execute('SHOW DATABASES LIKE ?', [database])
    
    if (rows.length === 0) {
      console.log('⚠️  Database does not exist. Creating it...')
      await connection.execute(`CREATE DATABASE IF NOT EXISTS ${database}`)
      console.log('✅ Database created successfully!')
    } else {
      console.log('✅ Database exists!')
    }

    // Test if tables exist
    const [tables] = await connection.execute('SHOW TABLES')
    console.log(`📊 Found ${tables.length} tables in the database`)

    await connection.end()
    console.log('\n🎉 MySQL connection test completed successfully!')
    console.log('You can now run: npm run setup')

  } catch (error) {
    console.log('❌ Failed to connect to MySQL!')
    console.log('Error:', error.message)
    console.log('\n🔧 Troubleshooting:')
    console.log('1. Make sure MySQL is running')
    console.log('2. Check your credentials in .env file')
    console.log('3. Verify the database exists')
    console.log('4. Check if the user has proper permissions')
    console.log('\n📖 See MYSQL_SETUP.md for detailed instructions')
  }
}

// Check if mysql2 is installed
try {
  require('mysql2')
} catch (error) {
  console.log('📦 Installing mysql2...')
  const { execSync } = require('child_process')
  try {
    execSync('npm install mysql2', { stdio: 'inherit' })
  } catch (installError) {
    console.log('❌ Failed to install mysql2')
    console.log('Please run: npm install mysql2')
    return
  }
}

testMySQLConnection()
