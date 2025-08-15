const mysql = require('mysql2/promise');

async function addFinePaidCompleteEnum() {
  let connection;
  
  try {
    // Database connection configuration
    const dbConfig = {
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'school_library_db'
    };

    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database successfully');

    // Add the new enum value to the lost_damaged_report_resolutionType enum
    const alterTableSQL = `
      ALTER TABLE lost_damaged_report 
      MODIFY COLUMN resolutionType ENUM('REPLACEMENT', 'FINE_PAID', 'FINE_PAID_COMPLETE', 'WAIVED', 'PARTIAL_PAYMENT') NULL
    `;

    await connection.execute(alterTableSQL);
    console.log('Successfully added FINE_PAID_COMPLETE to resolutionType enum');

    // Verify the change
    const [rows] = await connection.execute(`
      SELECT COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'librarynext2' 
      AND TABLE_NAME = 'lost_damaged_report' 
      AND COLUMN_NAME = 'resolutionType'
    `);

    console.log('Current resolutionType enum values:', rows[0].COLUMN_TYPE);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

addFinePaidCompleteEnum();
