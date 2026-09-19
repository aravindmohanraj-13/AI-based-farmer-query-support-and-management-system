import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const testConnection = async () => {
  const host = process.env.MYSQL_HOST || 'localhost';
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const port = process.env.MYSQL_PORT || 3306;
  const database = process.env.MYSQL_DATABASE || 'agrisaarthi';

  console.log(`📡 Attempting connection to MySQL database "${database}" at ${host}:${port}...`);

  try {
    const connection = await mysql.createConnection({
      host,
      user,
      password,
      database,
      port
    });

    console.log('✅ Connection established successfully.');

    const [rows] = await connection.query('SELECT 1 + 1 AS result');
    if (rows && rows[0].result === 2) {
      console.log('⚡ Query Execution Test: SUCCESS (1 + 1 = 2)');
    }

    const [tables] = await connection.query('SHOW TABLES');
    console.log(`📊 Number of tables found in schema: ${tables.length}`);
    tables.forEach((t, idx) => {
      console.log(`   [${idx + 1}] ${Object.values(t)[0]}`);
    });

    await connection.end();
    console.log('🚀 MySQL Connection check completed successfully!');
  } catch (error) {
    console.error('❌ Connection Failed:');
    console.error(`   Message: ${error.message}`);
    console.error(`   Code: ${error.code}`);
    console.error('\nPlease verify that your MySQL server is running and your .env configuration details are correct.');
  }
};

testConnection();
