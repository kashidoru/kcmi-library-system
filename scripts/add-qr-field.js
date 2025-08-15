const mysql = require('mysql2/promise');
require('dotenv').config();

async function addQrField() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'school_library_db'
    });

    console.log('Connected to database successfully');

    // Add QR field to bookcopy table
    console.log('Adding QR field to bookcopy table...');
    await connection.execute(`
      ALTER TABLE bookcopy 
      ADD COLUMN qr VARCHAR(255) AFTER location
    `);
    console.log('✅ QR field added successfully');

    // Update existing copies with placeholder QR codes
    console.log('Updating existing copies with QR codes...');
    const [result] = await connection.execute(`
      UPDATE bookcopy 
      SET qr = CONCAT('QR-', id, '-', DATE_FORMAT(NOW(), '%Y')) 
      WHERE qr IS NULL
    `);
    console.log(`✅ Updated ${result.affectedRows} copies with QR codes`);

    // Add index for better performance
    console.log('Adding index for QR field...');
    await connection.execute(`
      CREATE INDEX idx_bookcopy_qr ON bookcopy(qr)
    `);
    console.log('✅ Index added successfully');

    // Verify the changes
    console.log('\nVerifying changes...');
    const [copies] = await connection.execute(`
      SELECT id, bookId, copyNumber, qr 
      FROM bookcopy 
      LIMIT 5
    `);
    
    console.log('Sample copies with QR codes:');
    copies.forEach(copy => {
      console.log(`  Copy ${copy.id}: ${copy.qr}`);
    });

    console.log('\n🎉 Database update completed successfully!');

  } catch (error) {
    console.error('❌ Error updating database:', error.message);
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('Note: QR field already exists, skipping...');
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

addQrField();
