const mysql = require('mysql2/promise');

async function checkCurrentStatus() {
  let connection;
  
  try {
    const dbConfig = {
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'school_library_db'
    };

    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database successfully');

    // Check current counts
    const [pendingCount] = await connection.execute(`
      SELECT COUNT(*) as count FROM lost_damaged_report WHERE status = 'PENDING'
    `);
    
    const [onProcessCount] = await connection.execute(`
      SELECT COUNT(*) as count FROM lost_damaged_report 
      WHERE status = 'RESOLVED' AND resolutionType = 'FINE_PAID'
    `);
    
    const [resolvedCount] = await connection.execute(`
      SELECT COUNT(*) as count FROM lost_damaged_report 
      WHERE status = 'RESOLVED' AND resolutionType IN ('FINE_PAID_COMPLETE', 'WAIVED', 'REPLACEMENT')
    `);

    console.log('\n=== Current Status ===');
    console.log(`Pending Reports: ${pendingCount[0].count}`);
    console.log(`On Process Reports: ${onProcessCount[0].count}`);
    console.log(`Resolved Reports: ${resolvedCount[0].count}`);

    // Show all reports
    const [reports] = await connection.execute(`
      SELECT id, reportType, status, resolutionType, fineAmount, reportDate
      FROM lost_damaged_report
      ORDER BY reportDate DESC
    `);

    console.log('\n=== All Reports ===');
    reports.forEach(report => {
      console.log(`ID: ${report.id.substring(0, 8)}...`);
      console.log(`Type: ${report.reportType}`);
      console.log(`Status: ${report.status}`);
      console.log(`Resolution: ${report.resolutionType || 'N/A'}`);
      console.log(`Fine: ₱${report.fineAmount || 0}`);
      console.log(`Date: ${report.reportDate}`);
      console.log('---');
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\nDatabase connection closed');
    }
  }
}

checkCurrentStatus();
