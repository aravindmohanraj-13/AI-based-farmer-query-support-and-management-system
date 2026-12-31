import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { localDb } from './localDb.js';
import { defaultGovernmentSchemes } from '../data/defaultSchemes.js';
import { defaultSeeds } from '../data/defaultSeeds.js';
import { runVersionedMigrations } from './migrations.js';
import { seedFlowerIntelligence } from '../services/flowerIntelligenceSeed.js';

dotenv.config();

let pool;
let useLocalDb = false;
let lastDbError = null;

export const getDbStatus = () => ({
  connected: Boolean(pool && !useLocalDb),
  mode: useLocalDb ? 'local-json-fallback' : (pool ? 'mysql' : 'disconnected'),
  database: process.env.MYSQL_DATABASE || 'agrisaarthi',
  error: lastDbError
});

const parseMysqlConnectionConfig = () => {
  const connUrl = (process.env.MYSQL_URL || process.env.DATABASE_URL || '').trim();
  const sslEnabled = process.env.MYSQL_SSL === 'true' || process.env.MYSQL_SSL === '1';
  const sslConfig = sslEnabled
    ? { rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false' }
    : undefined;

  if (connUrl && connUrl.startsWith('mysql')) {
    const parsed = new URL(connUrl);
    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: parsed.pathname ? parsed.pathname.replace(/^\//, '') : (process.env.MYSQL_DATABASE || 'agrisaarthi'),
      ssl: sslConfig
    };
  }

  return {
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'agrisaarthi',
    ssl: sslConfig
  };
};

export const connectDB = async () => {
  const cfg = parseMysqlConnectionConfig();
  const requireMysql = process.env.REQUIRE_MYSQL === 'true' || process.env.NODE_ENV === 'production';

  try {
    // 1. Ensure database exists when privileges permit (managed MySQL hosts often pre-create DB)
    console.log(`📡 Connecting to MySQL server at ${cfg.host}:${cfg.port}/${cfg.database}...`);
    if (process.env.MYSQL_SKIP_CREATE_DB !== 'true') {
      try {
        const connection = await mysql.createConnection({
          host: cfg.host,
          user: cfg.user,
          password: cfg.password,
          port: cfg.port,
          ...(cfg.ssl ? { ssl: cfg.ssl } : {})
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${cfg.database}\``);
        console.log(`✅ MySQL Database "${cfg.database}" verified/created.`);
        await connection.end();
      } catch (createErr) {
        console.warn(`⚠️ Skipping CREATE DATABASE check (${createErr.message}); attempting direct pool connection...`);
      }
    }

    // 2. Create pool pointing directly to database
    pool = mysql.createPool({
      host: cfg.host,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      port: cfg.port,
      ...(cfg.ssl ? { ssl: cfg.ssl } : {}),
      waitForConnections: true,
      connectionLimit: Number(process.env.MYSQL_POOL_LIMIT) || 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    });

    // Verify pool connectivity immediately
    const testConn = await pool.getConnection();
    testConn.release();
    useLocalDb = false;
    lastDbError = null;
    console.log('🚀 MySQL Connection Pool established successfully.');

    // 3. Initialize Tables
    await initializeTables();

    // 4. Run non-destructive versioned SQL migrations (002+) and idempotent reference seeding
    try {
      await runVersionedMigrations(pool);
      await seedFlowerIntelligence(pool);
    } catch (migErr) {
      console.warn('⚠️ Versioned migration / Flower Intelligence seed note:', migErr.message);
    }

  } catch (error) {
    lastDbError = error.message;
    console.warn('⚠️ MySQL Connection failed:', error.message);
    if (requireMysql && process.env.ALLOW_JSON_DB_FALLBACK !== 'true') {
      throw new Error(`Persistent MySQL connection is required in production (ALLOW_JSON_DB_FALLBACK!=true): ${error.message}`);
    }
    console.log('🔄 Falling back to local JSON database...');
    useLocalDb = true;
  }
};

const initializeTables = async () => {
  const tables = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(50) PRIMARY KEY,
      fullName VARCHAR(255) NOT NULL,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'farmer',
      status VARCHAR(50) NOT NULL DEFAULT 'active',
      phone VARCHAR(50) NOT NULL,
      email VARCHAR(255) DEFAULT '',
      district VARCHAR(255) NOT NULL,
      language VARCHAR(50) DEFAULT 'en',
      profileImage VARCHAR(255) DEFAULT '',
      onboardingCompleted TINYINT(1) DEFAULT 0,
      last_active TIMESTAMP NULL DEFAULT NULL,
      lastActive VARCHAR(64) DEFAULT NULL,
      isOnline TINYINT(1) DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Farmers table
    `CREATE TABLE IF NOT EXISTS farmers (
      id VARCHAR(50) PRIMARY KEY,
      userId VARCHAR(50) NOT NULL,
      farmerId VARCHAR(50) NOT NULL,
      district VARCHAR(255) DEFAULT '',
      state VARCHAR(255) DEFAULT 'Kerala',
      village VARCHAR(255) DEFAULT '',
      farmSize VARCHAR(50) DEFAULT '0',
      primaryCrop VARCHAR(255) DEFAULT '',
      soilType VARCHAR(255) DEFAULT 'Loamy',
      irrigationType VARCHAR(255) DEFAULT 'Well',
      farmingExperience VARCHAR(50) DEFAULT '0',
      mailingAddress TEXT DEFAULT NULL,
      queryHistory TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Experts table
    `CREATE TABLE IF NOT EXISTS experts (
      id VARCHAR(50) PRIMARY KEY,
      userId VARCHAR(50) NOT NULL,
      expertId VARCHAR(50) NOT NULL,
      specialization VARCHAR(255) NOT NULL,
      district VARCHAR(255) NOT NULL,
      experience VARCHAR(255) DEFAULT '',
      availability TINYINT(1) DEFAULT 1,
      assignedQueries INT DEFAULT 0,
      resolvedQueries INT DEFAULT 0,
      crops VARCHAR(255) DEFAULT 'Banana, Coconut, Paddy',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Admins table
    `CREATE TABLE IF NOT EXISTS admins (
      id VARCHAR(50) PRIMARY KEY,
      userId VARCHAR(50) NOT NULL,
      adminId VARCHAR(50) NOT NULL,
      department VARCHAR(255) DEFAULT 'System Administration',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Queries table
    `CREATE TABLE IF NOT EXISTS queries (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL,
      farmer_id VARCHAR(50) DEFAULT NULL,
      farmer_name VARCHAR(255) NOT NULL,
      query TEXT NOT NULL,
      query_text TEXT DEFAULT NULL,
      voice VARCHAR(255) DEFAULT '',
      image LONGTEXT DEFAULT NULL,
      domain VARCHAR(255) DEFAULT '',
      intent VARCHAR(255) DEFAULT '',
      complexity VARCHAR(255) DEFAULT 'Simple',
      confidence FLOAT DEFAULT 0,
      expert_required TINYINT(1) DEFAULT 0,
      district VARCHAR(255) DEFAULT '',
      response TEXT DEFAULT NULL,
      status VARCHAR(50) DEFAULT 'pending_ai',
      expert_id VARCHAR(50) DEFAULT NULL,
      expert_name VARCHAR(255) DEFAULT NULL,
      knowledge_sources TEXT DEFAULT NULL,
      feedback TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Knowledgebase table
    `CREATE TABLE IF NOT EXISTS knowledgebase (
      id VARCHAR(50) PRIMARY KEY,
      crop VARCHAR(255) NOT NULL,
      problem VARCHAR(255) NOT NULL,
      solution TEXT NOT NULL,
      prevention TEXT DEFAULT NULL,
      district VARCHAR(255) DEFAULT '',
      season VARCHAR(255) DEFAULT '',
      category VARCHAR(255) DEFAULT 'Crop Disease',
      images TEXT DEFAULT NULL,
      references_data TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Crops table
    `CREATE TABLE IF NOT EXISTS crops (
      id VARCHAR(50) PRIMARY KEY,
      sellerId VARCHAR(255) NOT NULL,
      sellerName VARCHAR(255) NOT NULL,
      cropName VARCHAR(255) NOT NULL,
      quantity VARCHAR(255) NOT NULL,
      soldQuantity FLOAT DEFAULT 0,
      initialQuantity VARCHAR(255) DEFAULT NULL,
      price FLOAT NOT NULL,
      unit VARCHAR(50) NOT NULL,
      location VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      whatsapp VARCHAR(50) DEFAULT '',
      description TEXT DEFAULT NULL,
      image VARCHAR(255) DEFAULT '',
      buyerInterest TEXT DEFAULT NULL,
      status VARCHAR(50) DEFAULT 'available',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Crop Orders table
    `CREATE TABLE IF NOT EXISTS crop_orders (
      id VARCHAR(50) PRIMARY KEY,
      cropId VARCHAR(50) NOT NULL,
      cropName VARCHAR(255) NOT NULL,
      sellerId VARCHAR(255) NOT NULL,
      sellerName VARCHAR(255) NOT NULL,
      buyerId VARCHAR(255) DEFAULT '',
      buyerName VARCHAR(255) NOT NULL,
      buyerPhone VARCHAR(50) NOT NULL,
      buyerAddress VARCHAR(255) DEFAULT '',
      quantitySold FLOAT NOT NULL,
      unit VARCHAR(50) DEFAULT 'kg',
      pricePerUnit FLOAT NOT NULL,
      totalRevenue FLOAT NOT NULL,
      orderStatus VARCHAR(50) DEFAULT 'CONFIRMED',
      paymentStatus VARCHAR(50) DEFAULT 'PAID',
      notes TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Expert Cases table
    `CREATE TABLE IF NOT EXISTS expert_cases (
      id VARCHAR(50) PRIMARY KEY,
      query_id VARCHAR(50) NOT NULL UNIQUE,
      farmer_id VARCHAR(50) NOT NULL,
      expert_id VARCHAR(50) DEFAULT NULL,
      domain VARCHAR(255) DEFAULT '',
      category VARCHAR(255) DEFAULT '',
      assignmentReason TEXT DEFAULT NULL,
      assignment_reason TEXT DEFAULT NULL,
      status VARCHAR(50) DEFAULT 'assigned',
      ai_analysis TEXT DEFAULT NULL,
      ai_escalation_reason TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Expert Responses table
    `CREATE TABLE IF NOT EXISTS expert_responses (
      id VARCHAR(50) PRIMARY KEY,
      query_id VARCHAR(50) NOT NULL UNIQUE,
      farmer_id VARCHAR(50) NOT NULL,
      expert_id VARCHAR(50) NOT NULL,
      response TEXT NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // OTP Verifications table
    `CREATE TABLE IF NOT EXISTS otp_verifications (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) DEFAULT NULL,
      email VARCHAR(255) DEFAULT NULL,
      phone VARCHAR(50) DEFAULT NULL,
      type VARCHAR(20) NOT NULL DEFAULT 'email',
      otp_hash VARCHAR(255) NOT NULL,
      purpose VARCHAR(50) NOT NULL DEFAULT 'REGISTRATION',
      status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
      attempt_count INT DEFAULT 0,
      resend_count INT DEFAULT 0,
      expires_at TIMESTAMP NOT NULL,
      verified_at TIMESTAMP NULL DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Reminders table
    `CREATE TABLE IF NOT EXISTS reminders (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL,
      crop VARCHAR(255) NOT NULL,
      task VARCHAR(255) NOT NULL,
      date VARCHAR(50) NOT NULL,
      triggered TINYINT(1) DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Forum Posts table
    `CREATE TABLE IF NOT EXISTS forum_posts (
      id VARCHAR(50) PRIMARY KEY,
      authorName VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      upvotes INT DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Forum Replies table
    `CREATE TABLE IF NOT EXISTS forum_replies (
      id VARCHAR(50) PRIMARY KEY,
      post_id VARCHAR(50) NOT NULL,
      authorName VARCHAR(255) NOT NULL,
      isExpert TINYINT(1) DEFAULT 0,
      content TEXT NOT NULL,
      upvotes INT DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Government Schemes table
    `CREATE TABLE IF NOT EXISTS government_schemes (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      eligibility TEXT NOT NULL,
      benefits TEXT NOT NULL,
      required_documents TEXT NOT NULL,
      instructions TEXT NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Scheme Applications table
    `CREATE TABLE IF NOT EXISTS scheme_applications (
      id VARCHAR(50) PRIMARY KEY,
      scheme_id VARCHAR(50) NOT NULL,
      user_id VARCHAR(50) NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'Pending',
      details TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Farm Records table
    `CREATE TABLE IF NOT EXISTS farm_records (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL,
      cropName VARCHAR(255) NOT NULL,
      landArea FLOAT NOT NULL,
      soilType VARCHAR(255) DEFAULT '',
      location VARCHAR(255) DEFAULT '',
      plantingDate VARCHAR(100) DEFAULT '',
      harvestDate VARCHAR(100) DEFAULT '',
      activity VARCHAR(255) DEFAULT '',
      status VARCHAR(255) DEFAULT 'Vegetative',
      notes TEXT DEFAULT NULL,
      yield FLOAT DEFAULT 0,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Chat Messages table
    `CREATE TABLE IF NOT EXISTS chat_messages (
      id VARCHAR(50) PRIMARY KEY,
      sender_id VARCHAR(50) NOT NULL,
      receiver_id VARCHAR(50) NOT NULL,
      message TEXT NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Chat Notifications table
    `CREATE TABLE IF NOT EXISTS chat_notifications (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL,
      partner_id VARCHAR(50) NOT NULL,
      message_id VARCHAR(50) NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    // Feedbacks table
    `CREATE TABLE IF NOT EXISTS feedbacks (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(50) DEFAULT '',
      message TEXT NOT NULL,
      status VARCHAR(50) DEFAULT 'pending',
      resolution TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Buyers table
    `CREATE TABLE IF NOT EXISTS buyers (
      id VARCHAR(50) PRIMARY KEY,
      userId VARCHAR(50) NOT NULL,
      shopName VARCHAR(255) NOT NULL,
      shopAddress TEXT NOT NULL,
      shopLocation VARCHAR(255) DEFAULT '',
      contactNumber VARCHAR(50) NOT NULL,
      email VARCHAR(255) DEFAULT '',
      buyerName VARCHAR(255) NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    // Seeds table
    `CREATE TABLE IF NOT EXISTS seeds (
      id VARCHAR(50) PRIMARY KEY,
      cropName VARCHAR(255) NOT NULL,
      varietyName VARCHAR(255) NOT NULL,
      seedType VARCHAR(100) DEFAULT 'Certified Seed',
      brand VARCHAR(255) DEFAULT '',
      sourceType VARCHAR(50) NOT NULL DEFAULT 'Government',
      sourceName VARCHAR(255) NOT NULL,
      district VARCHAR(100) NOT NULL,
      location VARCHAR(255) DEFAULT '',
      address TEXT DEFAULT NULL,
      price FLOAT DEFAULT NULL,
      priceUnit VARCHAR(50) DEFAULT 'kg',
      quantityAvailable VARCHAR(100) DEFAULT NULL,
      stockStatus VARCHAR(50) DEFAULT 'VERIFY',
      phone VARCHAR(50) DEFAULT NULL,
      whatsapp VARCHAR(50) DEFAULT NULL,
      verified TINYINT(1) DEFAULT 0,
      lastVerified TIMESTAMP NULL DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  ];

  for (const query of tables) {
    await pool.execute(query);
  }

  // Safe schema migrations
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN last_active TIMESTAMP NULL DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN lastActive VARCHAR(64) DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN isOnline TINYINT(1) DEFAULT 0');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE queries ADD COLUMN resolved_at TIMESTAMP NULL DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE expert_cases ADD COLUMN assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE feedbacks ADD COLUMN category VARCHAR(100) DEFAULT "General Feedback"');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE feedbacks ADD COLUMN rating INT DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE feedbacks ADD COLUMN role VARCHAR(50) DEFAULT "Farmer"');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN shopName VARCHAR(255) DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN shopAddress TEXT DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE users ADD COLUMN shopLocation VARCHAR(255) DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE crops ADD COLUMN totalAmount FLOAT DEFAULT 0');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE crops ADD COLUMN status VARCHAR(50) DEFAULT "available"');
  } catch (error) {
    // Ignore error if column already exists
  }

  // Seed default Government Schemes
  try {
    let seededCount = 0;
    for (const sc of defaultGovernmentSchemes) {
      const [existing] = await pool.execute('SELECT COUNT(*) as count FROM government_schemes WHERE id = ?', [sc.id]);
      if (existing[0].count === 0) {
        await pool.execute(
          'INSERT INTO government_schemes (id, name, description, eligibility, benefits, required_documents, instructions) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [sc.id, sc.name, sc.description, sc.eligibility, sc.benefits, sc.required_documents, sc.instructions]
        );
        seededCount++;
      }
    }
    if (seededCount > 0) {
      console.log(`✅ Seeded ${seededCount} new Government Schemes successfully in MySQL.`);
    }
  } catch (e) {
    console.error('Error seeding government schemes:', e);
  }

  // Ensure users table has emailVerified and phoneVerified columns
  try {
    await pool.execute(`ALTER TABLE users ADD COLUMN emailVerified TINYINT(1) DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE users ADD COLUMN phoneVerified TINYINT(1) DEFAULT 0`);
  } catch (e) {}

  // Ensure otp_verifications has channel tracking columns
  try {
    await pool.execute(`ALTER TABLE otp_verifications ADD COLUMN email_sent TINYINT(1) DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE otp_verifications ADD COLUMN sms_sent TINYINT(1) DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE otp_verifications ADD COLUMN email_verified TINYINT(1) DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE otp_verifications ADD COLUMN phone_verified TINYINT(1) DEFAULT 0`);
  } catch (e) {}

  // Ensure farmers table has district and queryHistory columns (handles cases where tables already existed)
  try {
    await pool.execute(`ALTER TABLE farmers ADD COLUMN district VARCHAR(255) DEFAULT ''`);
  } catch (e) { /* ignore if already exists */ }
  try {
    await pool.execute(`ALTER TABLE farmers ADD COLUMN queryHistory TEXT DEFAULT NULL`);
  } catch (e) { /* ignore if already exists */ }

  // Ensure queries table has the manual verification columns (handles cases where tables already existed)
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN farmer_id VARCHAR(50) DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN crop VARCHAR(255) DEFAULT ''`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN category VARCHAR(255) DEFAULT ''`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN query_text TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_required TINYINT(1) DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_name VARCHAR(255) DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN knowledge_sources TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_response TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN language VARCHAR(50) DEFAULT 'en'`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN ai_response TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN category VARCHAR(255) DEFAULT ''`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN assignmentReason TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN assignment_reason TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN assignment_type VARCHAR(50) DEFAULT 'DOMAIN_MATCH'`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN assigned_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE expert_cases ADD COLUMN assignedAt TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE experts ADD COLUMN crops VARCHAR(255) DEFAULT 'Banana, Coconut, Paddy'`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE forum_posts ADD COLUMN author_id VARCHAR(50) DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE forum_replies ADD COLUMN author_id VARCHAR(50) DEFAULT NULL`);
  } catch (e) {}

  // Safe migrations for queries table (Dual response & Expert routing)
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN query_id VARCHAR(50) DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN query_type VARCHAR(50) DEFAULT 'AI_ADVISORY'`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN ai_confidence FLOAT DEFAULT 0`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_private_notes TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_ai_analysis TEXT DEFAULT NULL`);
  } catch (e) {}
  try {
    await pool.execute(`ALTER TABLE queries ADD COLUMN expert_responded_at TIMESTAMP NULL DEFAULT NULL`);
  } catch (e) {}

  // Ensure queries.image can store compressed base64 plant photos (fixes ER_DATA_TOO_LONG on VARCHAR(255))
  try {
    await pool.execute(`ALTER TABLE queries MODIFY COLUMN image LONGTEXT DEFAULT NULL`);
  } catch (e) {
    console.warn('⚠️ queries.image LONGTEXT migration note:', e.message);
  }

  // Seed default Seeds if table is empty
  try {
    const [seedRows] = await pool.execute('SELECT COUNT(*) as count FROM seeds');
    if (seedRows && seedRows[0].count === 0) {
      let count = 0;
      for (const s of defaultSeeds) {
        await pool.execute(
          `INSERT INTO seeds (id, cropName, varietyName, seedType, brand, sourceType, sourceName, district, location, address, price, priceUnit, quantityAvailable, stockStatus, phone, whatsapp, verified, lastVerified)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id, s.cropName, s.varietyName, s.seedType, s.brand, s.sourceType, s.sourceName,
            s.district, s.location, s.address, s.price, s.priceUnit, s.quantityAvailable,
            s.stockStatus, s.phone, s.whatsapp, s.verified ? 1 : 0, s.lastVerified ? s.lastVerified.slice(0, 19).replace('T', ' ') : null
          ]
        );
        count++;
      }
      if (count > 0) {
        console.log(`✅ Seeded ${count} verified Kerala Seed records in MySQL.`);
      }
    }
  } catch (seedErr) {
    console.warn('⚠️ Seed table initialization note:', seedErr.message);
  }

  console.log('✅ All MySQL database tables initialized/verified.');
};

export const getDb = () => {
  return pool;
};

export class MySQLCollection {
  constructor(tableName) {
    this.tableName = tableName;
  }

  _buildWhere(query) {
    const keys = Object.keys(query);
    if (keys.length === 0) return { sql: '1=1', params: [] };
    const conditions = [];
    const params = [];
    for (let key of keys) {
      let colName = key;
      if (key === '_id') colName = 'id';
      if (key === 'references') colName = 'references_data';

      const val = query[key];
      if (val === undefined || val === null) {
        conditions.push(`${colName} IS NULL`);
      } else {
        conditions.push(`${colName} = ?`);
        params.push(val);
      }
    }
    return { sql: conditions.join(' AND '), params };
  }

  _parseRow(row) {
    if (!row) return null;
    const item = { ...row };
    item._id = item.id;

    // Parse JSON/Text fields
    if (item.feedback && typeof item.feedback === 'string') {
      try { item.feedback = JSON.parse(item.feedback); } catch (e) { }
    }
    if (item.images && typeof item.images === 'string') {
      try { item.images = JSON.parse(item.images); } catch (e) { }
    }
    if (item.references_data !== undefined) {
      item.references = [];
      if (item.references_data && typeof item.references_data === 'string') {
        try { item.references = JSON.parse(item.references_data); } catch (e) { }
      }
      delete item.references_data;
    }
    if (item.buyerInterest && typeof item.buyerInterest === 'string') {
      try { item.buyerInterest = JSON.parse(item.buyerInterest); } catch (e) { }
    }

    if (item.onboardingCompleted !== undefined) {
      item.onboardingCompleted = !!item.onboardingCompleted;
      item.profile_completed = item.onboardingCompleted;
      item.isProfileCompleted = item.onboardingCompleted;
    }
    if (item.availability !== undefined) {
      item.availability = !!item.availability;
    }
    if (item.isOnline !== undefined) {
      item.isOnline = !!item.isOnline;
    }

    return item;
  }

  async find(query = {}) {
    if (useLocalDb) {
      return localDb[this.tableName].find(query);
    }
    const { sql, params } = this._buildWhere(query);
    const [rows] = await pool.execute(`SELECT * FROM ${this.tableName} WHERE ${sql}`, params);
    return rows.map(r => this._parseRow(r));
  }

  async findOne(query = {}) {
    if (useLocalDb) {
      return localDb[this.tableName].findOne(query);
    }
    const { sql, params } = this._buildWhere(query);
    const [rows] = await pool.execute(`SELECT * FROM ${this.tableName} WHERE ${sql} LIMIT 1`, params);
    return rows.length > 0 ? this._parseRow(rows[0]) : null;
  }

  async findById(id) {
    if (useLocalDb) {
      return localDb[this.tableName].findById(id);
    }
    return this.findOne({ id: String(id) });
  }

  async create(data) {
    if (useLocalDb) {
      return localDb[this.tableName].create(data);
    }
    const id = data.id || data._id || Math.random().toString(36).substring(2, 9);
    const cleanData = { ...data };
    delete cleanData._id;
    cleanData.id = id;

    // Serialize JSON arrays/objects
    if (cleanData.feedback && typeof cleanData.feedback === 'object') {
      cleanData.feedback = JSON.stringify(cleanData.feedback);
    }
    if (cleanData.images && Array.isArray(cleanData.images)) {
      cleanData.images = JSON.stringify(cleanData.images);
    }
    if (cleanData.references && Array.isArray(cleanData.references)) {
      cleanData.references_data = JSON.stringify(cleanData.references);
      delete cleanData.references;
    }
    if (cleanData.buyerInterest && Array.isArray(cleanData.buyerInterest)) {
      cleanData.buyerInterest = JSON.stringify(cleanData.buyerInterest);
    }

    if (cleanData.onboardingCompleted !== undefined) {
      cleanData.onboardingCompleted = cleanData.onboardingCompleted ? 1 : 0;
    }
    if (cleanData.availability !== undefined) {
      cleanData.availability = cleanData.availability ? 1 : 0;
    }
    if (cleanData.isOnline !== undefined) {
      cleanData.isOnline = cleanData.isOnline ? 1 : 0;
    }

    const columns = Object.keys(cleanData);
    const placeholders = columns.map(() => '?').join(', ');
    const values = columns.map(col => cleanData[col]);

    await pool.execute(
      `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders})`,
      values
    );

    return this.findById(id);
  }

  async findByIdAndUpdate(id, updateData) {
    if (useLocalDb) {
      return localDb[this.tableName].findByIdAndUpdate(id, updateData);
    }
    const cleanUpdate = { ...updateData };
    delete cleanUpdate._id;
    delete cleanUpdate.id;

    if (cleanUpdate.feedback && typeof cleanUpdate.feedback === 'object') {
      cleanUpdate.feedback = JSON.stringify(cleanUpdate.feedback);
    }
    if (cleanUpdate.images && Array.isArray(cleanUpdate.images)) {
      cleanUpdate.images = JSON.stringify(cleanUpdate.images);
    }
    if (cleanUpdate.references && Array.isArray(cleanUpdate.references)) {
      cleanUpdate.references_data = JSON.stringify(cleanUpdate.references);
      delete cleanUpdate.references;
    }
    if (cleanUpdate.buyerInterest && Array.isArray(cleanUpdate.buyerInterest)) {
      cleanUpdate.buyerInterest = JSON.stringify(cleanUpdate.buyerInterest);
    }

    if (cleanUpdate.onboardingCompleted !== undefined) {
      cleanUpdate.onboardingCompleted = cleanUpdate.onboardingCompleted ? 1 : 0;
    }
    if (cleanUpdate.availability !== undefined) {
      cleanUpdate.availability = cleanUpdate.availability ? 1 : 0;
    }
    if (cleanUpdate.isOnline !== undefined) {
      cleanUpdate.isOnline = cleanUpdate.isOnline ? 1 : 0;
    }

    const columns = Object.keys(cleanUpdate);
    if (columns.length === 0) return this.findById(id);

    const setClause = columns.map(col => `${col} = ?`).join(', ');
    const values = columns.map(col => cleanUpdate[col]);
    values.push(String(id));

    await pool.execute(
      `UPDATE ${this.tableName} SET ${setClause} WHERE id = ?`,
      values
    );

    return this.findById(id);
  }

  async updateOne(query, updateData) {
    if (useLocalDb) {
      return localDb[this.tableName].updateOne(query, updateData);
    }
    const item = await this.findOne(query);
    if (!item) return null;
    return this.findByIdAndUpdate(item.id, updateData);
  }

  async deleteMany(query = {}) {
    if (useLocalDb) {
      return localDb[this.tableName].deleteMany(query);
    }
    const { sql, params } = this._buildWhere(query);
    const [result] = await pool.execute(`DELETE FROM ${this.tableName} WHERE ${sql}`, params);
    return { deletedCount: result.affectedRows || 0 };
  }

  async deleteOne(query = {}) {
    if (useLocalDb) {
      const item = await this.findOne(query);
      if (!item) return { deletedCount: 0 };
      return this.deleteMany({ id: item.id });
    }
    const item = await this.findOne(query);
    if (!item) return { deletedCount: 0 };
    return this.deleteMany({ id: item.id });
  }
}

let localTxQueue = Promise.resolve();

/**
 * Execute critical authentication / OTP state transitions inside an atomic transaction.
 * - MySQL mode: acquires a pooled connection, BEGINs a transaction, uses SELECT ... FOR UPDATE
 *   and conditional UPDATEs asserting affectedRows === 1, COMMITs on success, ROLLBACKs on failure.
 * - Local JSON fallback mode: serializes concurrent transactions via an in-process mutex and
 *   restores the full pre-transaction snapshot on error.
 */
export const runTransaction = async (fn) => {
  if (!useLocalDb && pool) {
    const conn = await pool.getConnection();
    const tx = {
      isMySQL: true,
      async findOtpById(id) {
        const [rows] = await conn.execute(
          'SELECT * FROM otp_verifications WHERE id = ? LIMIT 1 FOR UPDATE',
          [String(id)]
        );
        return rows.length > 0 ? rows[0] : null;
      },
      async consumeVerifiedOtp({ id, purpose, userId = null, email = null, phone = null, requireEmailVerified = false, requirePhoneVerified = false, requireEmailSent = false, requireSmsSent = false }) {
        const conditions = ['id = ?', 'status = ?', 'purpose = ?'];
        const params = [String(id), 'VERIFIED', String(purpose)];

        if (userId !== null && userId !== undefined) {
          conditions.push('user_id = ?');
          params.push(String(userId));
        }
        if (email !== null && email !== undefined) {
          conditions.push('email = ?');
          params.push(String(email));
        }
        if (phone !== null && phone !== undefined) {
          conditions.push('phone = ?');
          params.push(String(phone));
        }
        if (requireEmailVerified) conditions.push('email_verified = 1');
        if (requirePhoneVerified) conditions.push('phone_verified = 1');
        if (requireEmailSent) conditions.push('email_sent = 1');
        if (requireSmsSent) conditions.push('sms_sent = 1');

        const [result] = await conn.execute(
          `UPDATE otp_verifications SET status = 'EXPIRED', updated_at = NOW() WHERE ${conditions.join(' AND ')}`,
          params
        );
        return (result?.affectedRows || 0) === 1;
      },
      async findUserById(id) {
        const [rows] = await conn.execute(
          'SELECT * FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
          [String(id)]
        );
        return rows.length > 0 ? rows[0] : null;
      },
      async findAllUsers() {
        const [rows] = await conn.execute('SELECT * FROM users');
        return rows;
      },
      async updateUserPassword(userId, hashedPassword) {
        const [result] = await conn.execute(
          'UPDATE users SET password = ?, updatedAt = NOW() WHERE id = ?',
          [hashedPassword, String(userId)]
        );
        return (result?.affectedRows || 0) === 1;
      },
      async createUser(data) {
        const id = data.id || data._id || Math.random().toString(36).substring(2, 9);
        const cleanData = { ...data };
        delete cleanData._id;
        cleanData.id = id;
        if (cleanData.onboardingCompleted !== undefined) {
          cleanData.onboardingCompleted = cleanData.onboardingCompleted ? 1 : 0;
        }
        const columns = Object.keys(cleanData);
        const placeholders = columns.map(() => '?').join(', ');
        const values = columns.map(col => cleanData[col]);
        await conn.execute(
          `INSERT INTO users (${columns.join(', ')}) VALUES (${placeholders})`,
          values
        );
        const [rows] = await conn.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
        return rows[0] || { ...cleanData, _id: id };
      },
      async createBuyer(data) {
        const id = data.id || data._id || Math.random().toString(36).substring(2, 9);
        const cleanData = { ...data };
        delete cleanData._id;
        cleanData.id = id;
        const columns = Object.keys(cleanData);
        const placeholders = columns.map(() => '?').join(', ');
        const values = columns.map(col => cleanData[col]);
        await conn.execute(
          `INSERT INTO buyers (${columns.join(', ')}) VALUES (${placeholders})`,
          values
        );
        return cleanData;
      },
      async createFarmer(data) {
        const id = data.id || data._id || Math.random().toString(36).substring(2, 9);
        const cleanData = { ...data };
        delete cleanData._id;
        cleanData.id = id;
        if (cleanData.queryHistory && Array.isArray(cleanData.queryHistory)) {
          cleanData.queryHistory = JSON.stringify(cleanData.queryHistory);
        }
        const columns = Object.keys(cleanData);
        const placeholders = columns.map(() => '?').join(', ');
        const values = columns.map(col => cleanData[col]);
        await conn.execute(
          `INSERT INTO farmers (${columns.join(', ')}) VALUES (${placeholders})`,
          values
        );
        return cleanData;
      }
    };

    try {
      await conn.beginTransaction();
      const result = await fn(tx);
      await conn.commit();
      return result;
    } catch (err) {
      try {
        await conn.rollback();
      } catch (_) {
        // Ignore rollback failure when connection already dropped
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  // Serialized mutex + snapshot rollback for local JSON fallback mode (also used in tests)
  const run = async () => {
    const snapshot = JSON.stringify(localDb.users._read());
    const tx = {
      isMySQL: false,
      async findOtpById(id) {
        return localDb.otp_verifications.findById(id);
      },
      async consumeVerifiedOtp({ id, purpose, userId = null, email = null, phone = null, requireEmailVerified = false, requirePhoneVerified = false, requireEmailSent = false, requireSmsSent = false }) {
        const dbData = localDb.otp_verifications._read();
        const list = dbData.otp_verifications || [];
        let matched = 0;
        let idx = -1;
        for (let i = 0; i < list.length; i++) {
          const r = list[i];
          if (String(r.id) !== String(id) && String(r._id) !== String(id)) continue;
          if (r.status !== 'VERIFIED') continue;
          if (r.purpose !== purpose) continue;
          if (userId !== null && userId !== undefined && String(r.user_id) !== String(userId)) continue;
          if (email !== null && email !== undefined && r.email !== email) continue;
          if (phone !== null && phone !== undefined && r.phone !== phone) continue;
          if (requireEmailVerified && Number(r.email_verified) !== 1) continue;
          if (requirePhoneVerified && Number(r.phone_verified) !== 1) continue;
          if (requireEmailSent && Number(r.email_sent) !== 1) continue;
          if (requireSmsSent && Number(r.sms_sent) !== 1) continue;
          matched += 1;
          idx = i;
        }
        if (matched !== 1 || idx === -1) return false;
        list[idx] = { ...list[idx], status: 'EXPIRED', updated_at: new Date().toISOString(), updatedAt: new Date().toISOString() };
        dbData.otp_verifications = list;
        localDb.otp_verifications._write(dbData);
        return true;
      },
      async findUserById(id) {
        return localDb.users.findById(id);
      },
      async findAllUsers() {
        return localDb.users.find({});
      },
      async updateUserPassword(userId, hashedPassword) {
        const dbData = localDb.users._read();
        const list = dbData.users || [];
        const idx = list.findIndex(u => String(u.id) === String(userId) || String(u._id) === String(userId));
        if (idx === -1) return false;
        list[idx] = { ...list[idx], password: hashedPassword, updatedAt: new Date().toISOString() };
        dbData.users = list;
        localDb.users._write(dbData);
        return true;
      },
      async createUser(data) {
        return localDb.users.create(data);
      },
      async createBuyer(data) {
        return localDb.buyers.create(data);
      },
      async createFarmer(data) {
        return localDb.farmers.create(data);
      }
    };

    try {
      return await fn(tx);
    } catch (err) {
      localDb.users._write(JSON.parse(snapshot));
      throw err;
    }
  };

  const resultPromise = localTxQueue.then(run, run);
  localTxQueue = resultPromise.catch(() => {});
  return resultPromise;
};
