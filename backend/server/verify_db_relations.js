import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const verifyRelations = async () => {
  const host = process.env.MYSQL_HOST || 'localhost';
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const port = process.env.MYSQL_PORT || 3306;
  const database = process.env.MYSQL_DATABASE || 'agrisaarthi';

  try {
    const connection = await mysql.createConnection({
      host,
      user,
      password,
      database,
      port
    });

    console.log('📡 Connected to MySQL database for relationship validation.\n');

    // 1. Select from queries
    const [queries] = await connection.query(`
      SELECT 
        id, 
        farmer_id, 
        query_text, 
        domain, 
        complexity, 
        confidence, 
        expert_required, 
        status, 
        created_at, 
        updated_at 
      FROM queries 
      ORDER BY created_at DESC 
      LIMIT 2
    `);
    console.log('📊 SELECT queries LIMIT 2:');
    console.log(JSON.stringify(queries, null, 2));

    // 2. Select from expert_cases
    const [cases] = await connection.query(`
      SELECT * FROM expert_cases 
      ORDER BY created_at DESC 
      LIMIT 1
    `);
    console.log('\n📊 SELECT expert_cases LIMIT 1:');
    console.log(JSON.stringify(cases, null, 2));

    // 3. Select from expert_responses
    const [responses] = await connection.query(`
      SELECT * FROM expert_responses 
      ORDER BY created_at DESC 
      LIMIT 1
    `);
    console.log('\n📊 SELECT expert_responses LIMIT 1:');
    console.log(JSON.stringify(responses, null, 2));

    // 4. Verify IDs match
    if (queries.length > 0 && cases.length > 0 && responses.length > 0) {
      const q = queries[0];
      const c = cases[0];
      const r = responses[0];

      console.log('\n🔍 VERIFICATION CORRELATION CHECK:');
      console.log(`- Query ID (${q.id}) === Case Query ID (${c.query_id}): ${q.id === c.query_id}`);
      console.log(`- Query ID (${q.id}) === Response Query ID (${r.query_id}): ${q.id === r.query_id}`);
      console.log(`- Query Farmer ID (${q.farmer_id}) === Case Farmer ID (${c.farmer_id}): ${q.farmer_id === c.farmer_id}`);
      console.log(`- Query Farmer ID (${q.farmer_id}) === Response Farmer ID (${r.farmer_id}): ${q.farmer_id === r.farmer_id}`);
    }

    await connection.end();
  } catch (error) {
    console.error('❌ Validation Failed:', error.message);
  }
};

verifyRelations();
