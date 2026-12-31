// Trigger server restart for robust vision fallbacks and rate limit safeguards
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
// Trigger server restart to load Fast2SMS API route configurations


import bcrypt from 'bcryptjs';
import { connectDB, getDb, getDbStatus } from './config/db.js';
import { securityHeaders, createRateLimiter } from './middleware/securityMiddleware.js';
import ProviderFactory from './services/ai/ProviderFactory.js';
import authRoutes from './routes/authRoutes.js';
import queryRoutes from './routes/queryRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import knowledgeRoutes from './routes/knowledgeRoutes.js';
import { getUserDb } from './models/User.js';
import { getExpertDb } from './models/Expert.js';
import { getFarmerDb } from './models/Farmer.js';
import { getAdminDb } from './models/Admin.js';
import { getBuyerDb } from './models/Buyer.js';
import { getKnowledgeBaseDb } from './models/KnowledgeBase.js';
import AIService from './services/AIService.js';
import adminRoutes from './routes/adminRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import cropRoutes from './routes/cropRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import plantAssistantRoutes from './routes/plantAssistantRoutes.js';
import multimodalRoutes from './routes/multimodalRoutes.js';
import expertRoutes from './routes/expertRoutes.js';
import { getCropDb } from './models/Crop.js';
import reminderRoutes from './routes/reminderRoutes.js';
import forumRoutes from './routes/forumRoutes.js';
import schemeRoutes from './routes/schemeRoutes.js';
import farmRecordRoutes from './routes/farmRecordRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import seedRoutes from './routes/seedRoutes.js';
import { getEmergencyAlerts } from './controllers/adminController.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';
import fs from 'fs';

const app = express();
const PORT = process.env.PORT || 5001;
app.set('trust proxy', 1);

// Security & CORS Middlewares
app.use(securityHeaders);

const configuredOrigins = [
  process.env.CORS_ORIGIN,
  process.env.FRONTEND_URL
]
  .filter(Boolean)
  .flatMap(val => val.split(',').map(s => s.trim()).filter(Boolean));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (configuredOrigins.length === 0) {
      // Allow localhost in development if CORS_ORIGIN is not explicitly restricted
      if (process.env.NODE_ENV !== 'production' || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    }
    if (configuredOrigins.includes('*') || configuredOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin not allowed'));
  },
  credentials: true
}));

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 100,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait a few minutes before retrying.'
});

const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX) || 300,
  keyPrefix: 'api'
});

app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth/send-otp', authRateLimiter);
app.use('/api/auth/send-email-otp', authRateLimiter);
app.use('/api/auth/send-phone-otp', authRateLimiter);
app.use('/api/auth/verify-otp', authRateLimiter);
app.use('/api/auth/resend-otp', authRateLimiter);
app.use('/api/auth/forgot-password/verify', authRateLimiter);
app.use('/api/auth/forgot-password/verify-otp', authRateLimiter);
app.use('/api/auth/forgot-password/reset', authRateLimiter);
app.use('/api/', apiRateLimiter);

app.get(['/health', '/api/health'], (req, res) => {
  const provider = ProviderFactory.getProvider();
  const dbStatus = getDbStatus();
  const requireMysql = process.env.REQUIRE_MYSQL === 'true' || process.env.NODE_ENV === 'production';
  const dbHealthy = !requireMysql || dbStatus.connected;
  res.status(dbHealthy ? 200 : 503).json({
    success: dbHealthy,
    service: 'agrisaarthi-node-api',
    status: dbHealthy ? 'online' : 'degraded',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.round(process.uptime()),
    database: dbStatus,
    ai: {
      provider: provider.name,
      model: provider.getModel ? provider.getModel() : 'unknown',
      configured: provider.isAvailable(),
      pythonAiServiceUrlConfigured: Boolean((process.env.AI_SERVICE_URL || '').trim())
    }
  });
});

// Swagger OpenAPI Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'AgriSaarthi AI — API Documentation',
  customCss: `
    .swagger-ui .topbar { background-color: #1B4332; border-bottom: 2px solid #2E7D32; }
    .swagger-ui .topbar .topbar-wrapper .link { content: url('https://cdn-icons-png.flaticon.com/512/628/628283.png'); height: 38px; }
  `
}));
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json(swaggerSpec);
});
app.get('/swagger', (req, res) => res.redirect('/api-docs'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/expert', expertRoutes);
app.use('/api/plant-assistant', plantAssistantRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/farm-records', farmRecordRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/seeds', seedRoutes);
app.use('/api', multimodalRoutes);
app.get('/api/emergency-alerts', getEmergencyAlerts);

// Ensure uploads folder exists and serve it statically
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}
app.use('/uploads', express.static('uploads'));

// ML Predictor route for playground
app.post('/api/ml/predict', async (req, res) => {
  try {
    const result = await AIService.getMLPrediction(req.body);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Plant Disease Detection route
app.post('/api/ml/analyze-plant', async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ success: false, message: 'Image data is required' });
    }
    const result = await AIService.analyzePlantImage(image);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Root route
app.get('/', (req, res) => {
  res.send('🌾 AgriSaarthi AI Node.js Backend API is running...');
});

// Seed function
const seedDatabase = async () => {
  try {
    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();
    const FarmerDb = getFarmerDb();
    const AdminDb = getAdminDb();
    const KBDb = getKnowledgeBaseDb();
    const CropDb = getCropDb();

    // Check if seeded already
    const users = await UserDb.find({});
    if (users.length === 0) {
      console.log('🌱 Seeding default AgriSaarthi database data...');

    // 1. Create Users
    const salt = bcrypt.genSaltSync(10);
    const passwordHashFarmer = bcrypt.hashSync('Password@123', salt);
    const passwordHashExpert = bcrypt.hashSync('Password@123', salt);
    const passwordHashAdmin = bcrypt.hashSync('Admin@123', salt);

    const farmer = await UserDb.create({
      fullName: 'Hari Prasad',
      username: 'hari_prasad',
      password: passwordHashFarmer,
      district: 'Kottayam',
      language: 'ml',
      phone: '9876543210',
      email: 'hari.prasad@example.com',
      role: 'farmer',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&q=80'
    });

    const expert = await UserDb.create({
      fullName: 'Dr. Mathew Thomas',
      username: 'mathew_thomas',
      password: passwordHashExpert,
      district: 'Kottayam',
      language: 'en',
      phone: '8765432109',
      email: 'mathew.thomas@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80'
    });

    const admin = await UserDb.create({
      fullName: 'Admin Manager',
      username: 'admin',
      password: passwordHashAdmin,
      district: 'Ernakulam',
      language: 'en',
      phone: '7654321098',
      email: 'admin@agrisaarthi.org',
      role: 'admin',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
    });

    const buyer = await UserDb.create({
      fullName: 'Anand Varma (FreshMart)',
      username: 'buyer',
      password: passwordHashFarmer,
      district: 'Kottayam',
      language: 'en',
      phone: '9447123450',
      email: 'buyer@agrisaarthi.org',
      role: 'buyer',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80',
      shopName: 'FreshMart Organics & Wholesale',
      shopAddress: 'Baker Junction, Kottayam 686001',
      shopLocation: 'Kottayam',
      emailVerified: 1,
      phoneVerified: 1,
      onboardingCompleted: true
    });

    const BuyerDb = getBuyerDb();
    await BuyerDb.create({
      userId: buyer.id || buyer._id.toString(),
      shopName: 'FreshMart Organics & Wholesale',
      shopAddress: 'Baker Junction, Kottayam 686001',
      shopLocation: 'Kottayam',
      contactNumber: '9447123450',
      email: 'buyer@agrisaarthi.org',
      buyerName: 'Anand Varma'
    });

    // 2. Create Expert Profiles
    await ExpertDb.create({
      userId: expert.id || expert._id.toString(),
      expertId: 'EXP-20001',
      specialization: 'Plant Disease',
      district: 'Kottayam',
      experience: '12 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 14,
      crops: 'Banana, Coconut, Rubber'
    });

    // Create second expert: Pest Control
    const expert2 = await UserDb.create({
      fullName: 'Prof. Anjali Menon',
      username: 'anjali_menon',
      password: passwordHashExpert,
      district: 'Palakkad',
      language: 'en',
      phone: '8765432108',
      email: 'anjali.menon@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80'
    });

    await ExpertDb.create({
      userId: expert2.id || expert2._id.toString(),
      expertId: 'EXP-20002',
      specialization: 'Pest Control',
      district: 'Palakkad',
      experience: '8 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 9,
      crops: 'Chilli, Tomato, Paddy'
    });

    // Create third expert: Soil & Nutrient Management
    const expert3 = await UserDb.create({
      fullName: 'Dr. Suresh Kumar',
      username: 'suresh_kumar',
      password: passwordHashExpert,
      district: 'Thrissur',
      language: 'en',
      phone: '8765432107',
      email: 'suresh.kumar@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
    });

    await ExpertDb.create({
      userId: expert3.id || expert3._id.toString(),
      expertId: 'EXP-20003',
      specialization: 'Soil & Nutrient Management',
      district: 'Thrissur',
      experience: '15 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 21,
      crops: 'Paddy, Banana, Vegetables'
    });

    // Create fourth expert: Irrigation & Water Management
    const expert4 = await UserDb.create({
      fullName: 'Dr. Radhika Nair',
      username: 'radhika_nair',
      password: passwordHashExpert,
      district: 'Wayanad',
      language: 'en',
      phone: '8765432106',
      email: 'radhika.nair@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80'
    });

    await ExpertDb.create({
      userId: expert4.id || expert4._id.toString(),
      expertId: 'EXP-20004',
      specialization: 'Irrigation & Water Management',
      district: 'Wayanad',
      experience: '10 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 11,
      crops: 'Pepper, Cardamom, Coffee'
    });

    // Create fifth expert: Government Schemes
    const expert5 = await UserDb.create({
      fullName: 'Officer Rajesh V',
      username: 'rajesh_v',
      password: passwordHashExpert,
      district: 'Ernakulam',
      language: 'en',
      phone: '8765432105',
      email: 'rajesh.v@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'
    });

    await ExpertDb.create({
      userId: expert5.id || expert5._id.toString(),
      expertId: 'EXP-20005',
      specialization: 'Government Schemes',
      district: 'Ernakulam',
      experience: '7 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 18,
      crops: 'All Crops'
    });

    // Create sixth expert: Secondary Plant Disease Expert (for Multi-Expert Matching)
    const expert6 = await UserDb.create({
      fullName: 'Dr. Meera Krishnan',
      username: 'meera_krishnan',
      password: passwordHashExpert,
      district: 'Palakkad',
      language: 'en',
      phone: '8765432104',
      email: 'meera.krishnan@example.com',
      role: 'expert',
      status: 'active',
      profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80'
    });

    await ExpertDb.create({
      userId: expert6.id || expert6._id.toString(),
      expertId: 'EXP-20006',
      specialization: 'Plant Disease',
      district: 'Palakkad',
      experience: '11 years',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 16,
      crops: 'Paddy, Rice'
    });

    // 3. Create Farmer Profiles
    await FarmerDb.create({
      userId: farmer.id || farmer._id.toString(),
      farmerId: 'FMR-10001',
      district: 'Kottayam',
      state: 'Kerala',
      village: 'Kumarakom',
      farmSize: '2.5',
      primaryCrop: 'Banana',
      mailingAddress: 'Green Valley Villa, Kumarakom, Kottayam, Kerala',
      queryHistory: ['query_1']
    });

    // 4. Create Admin Profile
    await AdminDb.create({
      userId: admin.id || admin._id.toString(),
      adminId: 'ADM-30001',
      department: 'System Administration'
    });

    // 4. Create Knowledge Base articles
    await KBDb.create({
      crop: 'Coconut',
      problem: 'Bud Rot Disease',
      solution: 'Cut and remove infected crown tissues. Apply 1% Bordeaux mixture on the crown, or apply Bordeaux paste on the cut portion to prevent entry of water and pathogens.',
      prevention: 'Ensure proper aeration. Spray Bordeaux mixture (1%) on surrounding healthy trees as a preventive measure during the onset of monsoon.',
      district: 'Kottayam',
      season: 'Monsoon',
      category: 'Crop Disease',
      images: ['https://images.unsplash.com/photo-1596701062351-dfc799c22394?auto=format&fit=crop&w=400&q=80'],
      references: ['Coconut Development Board Advisory']
    });

    await KBDb.create({
      crop: 'Banana',
      problem: 'Sigatoka Leaf Spot',
      solution: 'Cut and burn heavily affected leaves. Spray Propiconazole (0.1%) or Carbendazim (0.1%) mixed with agricultural oil to check disease spread.',
      prevention: 'Provide optimal plant spacing to allow sunlight penetration and wind flow. Keep fields weed-free.',
      district: 'Kottayam',
      season: 'Monsoon',
      category: 'Crop Disease',
      images: ['https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=400&q=80'],
      references: ['Kerala Agricultural University (KAU) Package of Practices']
    });

    await KBDb.create({
      crop: 'Paddy',
      problem: 'Rice Blast (Magnaporthe oryzae)',
      solution: 'Spray Tricyclazole 75 WP @ 2g per liter of water. Avoid excessive nitrogen fertilizer.',
      prevention: 'Use disease-resistant varieties. Treat seeds with Pseudomonas fluorescens @ 10g/kg before sowing.',
      district: 'Palakkad',
      season: 'Autumn',
      category: 'Crop Disease',
      images: ['https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&w=400&q=80'],
      references: ['Integrated Pest Management Guidelines']
    });

      console.log('✅ Default data seeded successfully.');
    } else {
      console.log('User database already has data. Skipping primary seed.');
    }

    // Seed Crops
    // Clear previously seeded sellers
    await CropDb.deleteMany({ sellerId: 'seller_ramesh' });
    await CropDb.deleteMany({ sellerId: 'seller_selvi' });
    await CropDb.deleteMany({ sellerId: 'seller_murugan' });
    await CropDb.deleteMany({ sellerId: 'seller_suresh' });
    await CropDb.deleteMany({ sellerId: 'seller_anitha' });
    await CropDb.deleteMany({ sellerId: 'seller_rajeev' });

    const crops = await CropDb.find({});
    if (crops.length === 0) {
      console.log('🌱 Seeding sample crop marketplace listings (Kerala)...');
      
      await CropDb.create({
        sellerId: 'seller_suresh',
        sellerName: 'Suresh',
        cropName: 'Rice',
        quantity: '500 kg',
        price: 28,
        unit: 'kg',
        location: 'Palakkad, Kerala',
        phone: '9876543210',
        whatsapp: '9876543210',
        description: 'Fresh Kerala rice, high quality.',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
        buyerInterest: [
          {
            buyerId: 'buyer_101',
            buyerName: 'FreshMart Traders',
            buyerPhone: '9988776655',
            message: 'Looking for 1000kg of rice monthly.',
            createdAt: new Date().toISOString()
          }
        ]
      });

      await CropDb.create({
        sellerId: 'seller_anitha',
        sellerName: 'Anitha',
        cropName: 'Banana',
        quantity: '300 kg',
        price: 35,
        unit: 'kg',
        location: 'Thrissur, Kerala',
        phone: '9123456780',
        whatsapp: '9123456780',
        description: 'Organic Nendran banana.',
        image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=400&q=80',
        buyerInterest: [
          {
            buyerId: 'buyer_102',
            buyerName: 'GreenVeg Suppliers',
            buyerPhone: '8877665544',
            message: 'Need fresh bananas daily supply.',
            createdAt: new Date().toISOString()
          }
        ]
      });

      await CropDb.create({
        sellerId: 'seller_rajeev',
        sellerName: 'Rajeev',
        cropName: 'Coconut',
        quantity: '1000 pcs',
        price: 30,
        unit: 'pc',
        location: 'Kozhikode, Kerala',
        phone: '9012345678',
        whatsapp: '9012345678',
        description: 'Fresh farm coconuts available.',
        image: 'https://images.unsplash.com/photo-1596701062351-dfc799c22394?auto=format&fit=crop&w=400&q=80',
        buyerInterest: [
          {
            buyerId: 'buyer_103',
            buyerName: 'AgroBulk Buyers',
            buyerPhone: '7766554433',
            message: 'Bulk coconut purchase for export.',
            createdAt: new Date().toISOString()
          }
        ]
      });

      console.log('✅ Crop listings seeded successfully.');
    }
  } catch (error) {
    console.error('❌ Seeding error:', error);
  }
};

// Start Server
const startServer = async () => {
  await connectDB();
  await seedDatabase();
  
  if (!process.env.VERCEL) {
    app.listen(PORT, '0.0.0.0', () => {
      const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
      const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
      const openAiConfigured = Boolean(openAiKey && !openAiKey.startsWith('YOUR_') && !openAiKey.startsWith('sk-placeholder'));
      const geminiConfigured = Boolean(geminiKey && !geminiKey.startsWith('YOUR_') && !geminiKey.startsWith('gemini-placeholder'));
      const dbStatus = getDbStatus();
      console.log('=================================');
      console.log('🌾 AgriSaarthi AI Node.js Backend');
      console.log(`Bind: 0.0.0.0:${PORT}`);
      console.log(`Database Mode: ${dbStatus.mode} (${dbStatus.database})`);
      console.log(`AI Provider: ${process.env.AI_PROVIDER || 'openai'} | OpenAI: ${openAiConfigured ? 'CONFIGURED' : 'NOT CONFIGURED'} | Gemini: ${geminiConfigured ? 'CONFIGURED' : 'NOT CONFIGURED'}`);
      console.log('=================================');
    });
  }
};

startServer().catch((err) => {
  console.error('❌ Fatal server startup error:', err.message);
  process.exit(1);
});

export default app;
