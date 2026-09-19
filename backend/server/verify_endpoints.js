import { connectDB, getDb } from './config/db.js';
import dotenv from 'dotenv';
dotenv.config();

async function runTests() {
  console.log('🔄 Booting Database Integration Verification...');
  try {
    await connectDB();
    const pool = getDb();
    console.log('✅ Connected to MySQL DB');

    // Verify Government Schemes table
    const [schemes] = await pool.execute('SELECT COUNT(*) as count FROM government_schemes');
    console.log(`✅ Schemes count: ${schemes[0].count}`);

    // Verify Farm Records table
    const [records] = await pool.execute('SELECT COUNT(*) as count FROM farm_records');
    console.log(`✅ Farm records count: ${records[0].count}`);

    console.log('🎉 All integration tests passed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Integration tests failed:', err);
    process.exit(1);
  }
}

runTests();
