import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { localDb } from './localDb.js';

dotenv.config();

let pool;
let useLocalDb = false;

export const connectDB = async () => {
  const host = process.env.MYSQL_HOST || 'localhost';
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const port = process.env.MYSQL_PORT || 3306;
  const database = process.env.MYSQL_DATABASE || 'agrisaarthi';

  try {
    // 1. Connect without database to ensure database exists
    console.log(`📡 Connecting to MySQL server at ${host}:${port}...`);
    const connection = await mysql.createConnection({
      host,
      user,
      password,
      port
    });

    // 2. Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    console.log(`✅ MySQL Database "${database}" verified/created.`);
    await connection.end();

    // 3. Create pool pointing to database
    pool = mysql.createPool({
      host,
      user,
      password,
      database,
      port,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    console.log('🚀 MySQL Connection Pool established successfully.');

    // 4. Initialize Tables
    await initializeTables();

  } catch (error) {
    console.warn('⚠️ MySQL Connection failed:', error.message);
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
      image VARCHAR(255) DEFAULT '',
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
      price FLOAT NOT NULL,
      unit VARCHAR(50) NOT NULL,
      location VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      whatsapp VARCHAR(50) DEFAULT '',
      description TEXT DEFAULT NULL,
      image VARCHAR(255) DEFAULT '',
      buyerInterest TEXT DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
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
    await pool.execute('ALTER TABLE queries ADD COLUMN resolved_at TIMESTAMP NULL DEFAULT NULL');
  } catch (error) {
    // Ignore error if column already exists
  }
  try {
    await pool.execute('ALTER TABLE expert_cases ADD COLUMN assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  } catch (error) {
    // Ignore error if column already exists
  }

  // Seed default Government Schemes
  try {
    const defaultSchemes = [
      {
        id: 'scheme_kcc',
        name: 'Kisan Credit Card (KCC) Scheme',
        description: 'Provides term loans and meeting credit requirements for agricultural activities, cultivation, and maintenance of farm assets.',
        eligibility: 'All farmers, including owner-cultivators, tenant farmers, and sharecroppers.',
        benefits: 'Simplified credit access at low interest rates (around 4% after subvention). Covers post-harvest expenses and household consumption needs.',
        required_documents: 'Proof of land ownership, identity proof (Aadhaar/PAN), address proof, passport size photograph.',
        instructions: 'Fill the KCC application form online or visit your nearest cooperative bank with land details and identity documents.'
      },
      {
        id: 'scheme_pmkisan',
        name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
        description: 'An initiative by the Government of India that provides up to Rs. 6,000 per year in three equal installments directly into the bank accounts of small and marginal farmers.',
        eligibility: 'Small and marginal landholder farmer families with cultivable land holding up to 2 hectares.',
        benefits: 'Financial assistance of Rs. 6,000 per annum to meet crop input and domestic expenses.',
        required_documents: 'Land holding documents, Aadhaar card, bank account details, mobile number.',
        instructions: 'Register on the PM-KISAN online portal or visit the local Krishi Bhavan/CSC center to upload land records.'
      },
      {
        id: 'scheme_pmfby',
        name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
        description: 'A comprehensive crop insurance scheme to provide insurance coverage and financial support to farmers in the event of failure of any of the notified crops as a result of natural calamities, pests & diseases.',
        eligibility: 'All farmers growing notified crops in notified areas, including sharecroppers and tenant farmers.',
        benefits: 'Low premium rates (1.5% to 2% for food/oilseeds, 5% for commercial crops). Full insurance payout for crop loss.',
        required_documents: 'Land record details, sowing certificate, bank passbook, identity proof.',
        instructions: 'Apply online through the PMFBY portal or via bank/insurance agents within 10 days of sowing.'
      },
      {
        id: 'scheme_shc',
        name: 'Soil Health Card Scheme',
        description: 'Promotes soil test-based nutrient management and issues Soil Health Cards containing crop-wise fertilizer dosage recommendations.',
        eligibility: 'All farmers across India holding cultivable land.',
        benefits: 'Custom fertilizer dosage recommendations to optimize inputs, reduce costs, and increase crop yields.',
        required_documents: 'Land possession details, survey details, Aadhaar card.',
        instructions: 'Submit soil samples to local soil testing labs or Krishi Bhavan to receive your Soil Health Card.'
      },
      {
        id: 'scheme_pmksy',
        name: 'PM Krishi Sinchayee Yojana (PMKSY)',
        description: 'Promotes rainwater harvesting, field water conservation, and efficient micro-irrigation systems to improve farm water use efficiency.',
        eligibility: 'Individual landholders, self-help groups, and cooperative farming societies.',
        benefits: 'Up to 55% subsidy for small/marginal farmers and 45% for other farmers on micro-irrigation systems (drip/sprinkler).',
        required_documents: 'Land ownership proof, bank passbook, Aadhaar card, crop certificate.',
        instructions: 'Register online on the PMKSY state portal or submit application forms at your nearest Krishi Bhavan.'
      },
      {
        id: 'scheme_smam',
        name: 'Sub-Mission on Agricultural Mechanization (SMAM)',
        description: 'Promotes agricultural mechanization by providing direct subsidies on modern agricultural machinery, tractors, and tools.',
        eligibility: 'Individual landholding farmers, farming self-help groups, and custom hiring centers.',
        benefits: 'Financial subsidies ranging from 40% to 50% on tractors, tillers, rotavators, and harvesters.',
        required_documents: 'Aadhaar card, land holding records, bank account details, machinery quotation.',
        instructions: 'Apply through the Central Agricultural Machinery Direct Benefit Transfer (DBT) portal online.'
      }
    ];

    let seededCount = 0;
    for (const sc of defaultSchemes) {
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
