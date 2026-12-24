import bcrypt from 'bcryptjs';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';
import { getFarmerDb } from '../models/Farmer.js';
import { getQueryDb } from '../models/Query.js';
import { localDb } from '../config/localDb.js';
import { buildUploadUrl } from '../utils/urlHelper.js';

// Expert Management
export const getExperts = async (req, res) => {
  try {
    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();

    const users = await UserDb.find({ role: 'expert' });
    const profiles = await ExpertDb.find({});
    const now = Date.now();

    const experts = users.map(user => {
      const uId = user.id || user._id.toString();
      const profile = profiles.find(p => p.userId === uId) || {};

      // Real-time presence: Only online if expert has an active session (active within last 10 mins)
      const lastActiveTime = user.lastActive ? new Date(user.lastActive).getTime() : 0;
      const isRecentlyActive = (now - lastActiveTime) <= (10 * 60 * 1000);
      const isOnline = Boolean(user.isOnline && isRecentlyActive);

      return {
        id: uId,
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        email: user.email,
        district: user.district,
        language: user.language,
        status: user.status, // Account status: 'active' | 'blocked'
        isOnline,
        presence: isOnline ? 'online' : 'offline',
        lastActive: user.lastActive || null,
        specialization: profile.specialization || '',
        experience: profile.experience || '',
        availability: profile.availability !== undefined ? profile.availability : true,
        crops: profile.crops || 'Banana, Coconut, Paddy',
        assignedQueries: profile.assignedQueries || 0,
        resolvedQueries: profile.resolvedQueries || 0,
        averageResponseTime: profile.averageResponseTime || 0
      };
    });

    res.status(200).json({ success: true, count: experts.length, data: experts });
  } catch (error) {
    console.error('getExperts error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addExpert = async (req, res) => {
  try {
    const { fullName, username, password, phone, email, district, specialization, experience, crops } = req.body;

    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();

    const userExists = await UserDb.findOne({ username });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Username is already taken' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await UserDb.create({
      fullName,
      username,
      password: hashedPassword,
      phone,
      email: email || '',
      district,
      language: 'en',
      role: 'expert',
      status: 'active'
    });

    const profile = await ExpertDb.create({
      userId: user.id || user._id.toString(),
      specialization,
      experience,
      crops: crops || 'Banana, Coconut, Paddy',
      availability: true,
      assignedQueries: 0,
      resolvedQueries: 0,
      averageResponseTime: 0
    });

    res.status(201).json({
      success: true,
      message: 'Expert account created successfully',
      data: {
        id: user.id || user._id,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        status: user.status,
        specialization: profile.specialization,
        crops: profile.crops
      }
    });
  } catch (error) {
    console.error('addExpert error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExpert = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, phone, email, district, specialization, experience, crops, availability } = req.body;

    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();

    const user = await UserDb.findByIdAndUpdate(id, {
      fullName,
      phone,
      email: email || '',
      district
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Expert not found' });
    }

    const profile = await ExpertDb.findOne({ userId: String(id) });
    if (profile) {
      await ExpertDb.findByIdAndUpdate(profile.id, {
        specialization,
        experience,
        crops: crops !== undefined ? crops : profile.crops,
        availability: availability !== undefined ? availability : profile.availability
      });
    }

    res.status(200).json({ success: true, message: 'Expert updated successfully' });
  } catch (error) {
    console.error('updateExpert error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteExpert = async (req, res) => {
  try {
    const { id } = req.params;
    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();

    const user = await UserDb.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Expert not found' });
    }

    await UserDb.deleteMany({ id: String(id) });
    await ExpertDb.deleteMany({ userId: String(id) });

    res.status(200).json({ success: true, message: 'Expert deleted successfully' });
  } catch (error) {
    console.error('deleteExpert error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetExpertPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    const UserDb = getUserDb();
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await UserDb.findByIdAndUpdate(id, { password: hashedPassword });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Expert not found' });
    }

    res.status(200).json({ success: true, message: 'Expert password reset successfully' });
  } catch (error) {
    console.error('resetExpertPassword error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleExpertStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const UserDb = getUserDb();

    const user = await UserDb.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Expert not found' });
    }

    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    await UserDb.findByIdAndUpdate(id, { status: newStatus });

    res.status(200).json({ success: true, message: `Expert account ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`, status: newStatus });
  } catch (error) {
    console.error('toggleExpertStatus error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Farmer Management
export const getFarmers = async (req, res) => {
  try {
    const UserDb = getUserDb();
    const FarmerDb = getFarmerDb();

    const users = await UserDb.find({ role: 'farmer' });
    const profiles = await FarmerDb.find({});

    const farmers = users.map(user => {
      const uId = user.id || user._id.toString();
      const profile = profiles.find(p => p.userId === uId) || {};
      return {
        id: uId,
        farmerId: profile.farmerId || 'FMR-' + uId.substring(0, 6).toUpperCase(),
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        email: user.email,
        district: user.district,
        language: user.language,
        status: user.status,
        farmSize: profile.farmSize || '0',
        primaryCrop: profile.primaryCrop || '',
        village: profile.village || '',
        soilType: profile.soilType || 'Loamy',
        irrigationType: profile.irrigationType || 'Well',
        farmingExperience: profile.farmingExperience || '0',
        queryHistory: profile.queryHistory || []
      };
    });

    res.status(200).json({ success: true, count: farmers.length, data: farmers });
  } catch (error) {
    console.error('getFarmers error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleFarmerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const UserDb = getUserDb();

    const user = await UserDb.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    await UserDb.findByIdAndUpdate(id, { status: newStatus });

    res.status(200).json({ success: true, message: `Farmer account ${newStatus === 'active' ? 'unblocked' : 'blocked'} successfully`, status: newStatus });
  } catch (error) {
    console.error('toggleFarmerStatus error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addFarmer = async (req, res) => {
  try {
    const { fullName, username, password, phone, email, district, language, farmSize, primaryCrop, village } = req.body;

    const UserDb = getUserDb();
    const FarmerDb = getFarmerDb();

    const userExists = await UserDb.findOne({ username });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Username is already taken' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await UserDb.create({
      fullName,
      username,
      password: hashedPassword,
      phone,
      email: email || '',
      district,
      language: language || 'en',
      role: 'farmer',
      status: 'active'
    });

    const profile = await FarmerDb.create({
      userId: user.id || user._id.toString(),
      farmerId: 'FMR-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
      district: district || 'Kottayam',
      farmSize: farmSize || '0',
      primaryCrop: primaryCrop || '',
      village: village || '',
      queryHistory: []
    });

    res.status(201).json({
      success: true,
      message: 'Farmer account created successfully',
      data: {
        id: user.id || user._id,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        status: user.status,
        primaryCrop: profile.primaryCrop
      }
    });
  } catch (error) {
    console.error('addFarmer error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFarmer = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fullName,
      phone,
      email,
      district,
      language,
      farmSize,
      primaryCrop,
      village,
      soilType,
      irrigationType,
      farmingExperience,
      status
    } = req.body;

    const UserDb = getUserDb();
    const FarmerDb = getFarmerDb();

    let user = await UserDb.findById(id);
    let farmerProfile = await FarmerDb.findOne({ userId: id });

    // Fallback: If id is profile id or farmerId
    if (!user) {
      farmerProfile = await FarmerDb.findById(id) || await FarmerDb.findOne({ farmerId: id });
      if (farmerProfile) {
        user = await UserDb.findById(farmerProfile.userId);
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'Farmer account not found' });
    }

    const userId = user.id || user._id.toString();

    // 1. Update User Record (Preserve existing credentials and account ID)
    const userUpdates = {};
    if (fullName !== undefined) userUpdates.fullName = fullName.trim();
    if (phone !== undefined) userUpdates.phone = phone.trim();
    if (email !== undefined) userUpdates.email = email.trim();
    if (district !== undefined) userUpdates.district = district.trim();
    if (language !== undefined) userUpdates.language = language.trim();
    if (status !== undefined) userUpdates.status = status;

    if (Object.keys(userUpdates).length > 0) {
      await UserDb.findByIdAndUpdate(userId, userUpdates);
    }

    // 2. Update Farmer Profile (Strictly PRESERVE existing farmerId - NO duplicates)
    if (!farmerProfile) {
      farmerProfile = await FarmerDb.findOne({ userId });
    }

    const profileUpdates = {
      district: district ? district.trim() : (farmerProfile ? farmerProfile.district : user.district),
      farmSize: farmSize !== undefined ? String(farmSize).trim() : (farmerProfile ? farmerProfile.farmSize : '0'),
      primaryCrop: primaryCrop !== undefined ? primaryCrop.trim() : (farmerProfile ? farmerProfile.primaryCrop : ''),
      village: village !== undefined ? village.trim() : (farmerProfile ? farmerProfile.village : ''),
      soilType: soilType !== undefined ? soilType.trim() : (farmerProfile ? farmerProfile.soilType : 'Loamy'),
      irrigationType: irrigationType !== undefined ? irrigationType.trim() : (farmerProfile ? farmerProfile.irrigationType : 'Well'),
      farmingExperience: farmingExperience !== undefined ? String(farmingExperience).trim() : (farmerProfile ? farmerProfile.farmingExperience : '0')
    };

    if (farmerProfile) {
      await FarmerDb.findByIdAndUpdate(farmerProfile.id, profileUpdates);
    } else {
      await FarmerDb.create({
        userId,
        farmerId: 'FMR-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
        ...profileUpdates
      });
    }

    const updatedUser = await UserDb.findById(userId);
    const updatedProfile = await FarmerDb.findOne({ userId });

    res.status(200).json({
      success: true,
      message: 'Farmer information updated successfully without duplicate creation',
      data: {
        id: userId,
        farmerId: updatedProfile?.farmerId,
        fullName: updatedUser.fullName,
        username: updatedUser.username,
        phone: updatedUser.phone,
        email: updatedUser.email,
        district: updatedUser.district,
        language: updatedUser.language,
        status: updatedUser.status,
        farmSize: updatedProfile?.farmSize,
        primaryCrop: updatedProfile?.primaryCrop,
        village: updatedProfile?.village,
        soilType: updatedProfile?.soilType,
        irrigationType: updatedProfile?.irrigationType,
        farmingExperience: updatedProfile?.farmingExperience
      }
    });
  } catch (error) {
    console.error('updateFarmer error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Query Management
export const getAllQueries = async (req, res) => {
  try {
    const { status, expert_id, district } = req.query;
    const QueryDb = getQueryDb();

    const searchFilter = {};
    if (status) searchFilter.status = status;
    if (expert_id) searchFilter.expert_id = expert_id;
    if (district) searchFilter.district = district;

    const queries = await QueryDb.find(searchFilter);
    queries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({ success: true, count: queries.length, data: queries });
  } catch (error) {
    console.error('getAllQueries error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const reassignQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const { expert_id } = req.body;

    const QueryDb = getQueryDb();
    const UserDb = getUserDb();
    const ExpertDb = getExpertDb();

    // Verify expert user exists
    const expertUser = await UserDb.findById(expert_id);
    if (!expertUser || expertUser.role !== 'expert') {
      return res.status(400).json({ success: false, message: 'Invalid expert selected' });
    }

    const query = await QueryDb.findById(id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    // Decrement previous expert activeQueries count if applicable
    if (query.expert_id) {
      const prevProfile = await ExpertDb.findOne({ userId: query.expert_id });
      if (prevProfile) {
        const prevCount = Math.max(0, (prevProfile.activeQueries || 1) - 1);
        await ExpertDb.findByIdAndUpdate(prevProfile.id, { activeQueries: prevCount });
      }
    }

    // Update query with new expert assignment
    await QueryDb.findByIdAndUpdate(id, {
      expert_id: expertUser.id || expertUser._id.toString(),
      expert_name: expertUser.fullName,
      status: 'EXPERT_ASSIGNED'
    });

    // Sync expert_cases record for Admin oversight
    try {
      const { MySQLCollection } = await import('../config/db.js');
      const ExpertCaseDb = new MySQLCollection('expert_cases');
      const existingCase = await ExpertCaseDb.findOne({ query_id: id });
      const reassignedAt = new Date().toISOString();
      const caseData = {
        query_id: id,
        farmer_id: query.farmer_id || query.user_id || 'FMR-10001',
        expert_id: expertUser.id || expertUser._id.toString(),
        domain: query.domain || 'General Agriculture',
        category: query.category || query.domain || 'General Agriculture',
        assignment_type: 'ADMIN_REASSIGNED',
        assignment_reason: `Reassigned by Administrator to ${expertUser.fullName}`,
        assignmentReason: `Reassigned by Administrator to ${expertUser.fullName}`,
        status: 'EXPERT_ASSIGNED',
        assigned_at: reassignedAt,
        assignedAt: reassignedAt
      };
      if (existingCase) {
        await ExpertCaseDb.findByIdAndUpdate(existingCase.id, caseData);
      } else {
        await ExpertCaseDb.create({
          id: 'case_' + Math.random().toString(36).substring(2, 9),
          ...caseData
        });
      }
    } catch (caseErr) {
      console.warn('⚠️ [reassignQuery] Failed to sync expert_cases record:', caseErr.message);
    }

    // Increment new expert activeQueries count
    const nextProfile = await ExpertDb.findOne({ userId: expert_id });
    if (nextProfile) {
      const nextCount = (nextProfile.assignedQueries || nextProfile.activeQueries || 0) + 1;
      await ExpertDb.findByIdAndUpdate(nextProfile.id, {
        assignedQueries: nextCount,
        activeQueries: nextCount
      });
    }

    res.status(200).json({ success: true, message: 'Expert reassigned successfully' });
  } catch (error) {
    console.error('reassignQuery error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// File Upload
export const uploadFile = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const fileUrl = buildUploadUrl(req, req.file.filename);
  res.status(200).json({ success: true, url: fileUrl, filename: req.file.filename });
};

// Routing Statistics & Multi-Domain Analytics
export const getRoutingStats = async (req, res) => {
  try {
    const ExpertDb = getExpertDb();
    const QueryDb = getQueryDb();
    const experts = await ExpertDb.find({});
    const queries = await QueryDb.find({});

    const domainDistribution = {};
    for (const q of queries) {
      const d = (q.domain || 'AGRICULTURE').toUpperCase();
      domainDistribution[d] = (domainDistribution[d] || 0) + 1;
    }

    const resolved = queries.filter(q => q.status === 'RESOLVED' || q.status === 'resolved').length;
    const pending = queries.filter(q => q.status === 'ASSIGNED' || q.status === 'pending_expert' || q.status === 'IN_PROGRESS').length;

    res.status(200).json({
      success: true,
      data: {
        totalQueries: queries.length,
        resolvedQueries: resolved,
        pendingExpertQueries: pending,
        totalExperts: experts.length,
        activeExperts: experts.filter(e => e.availability === true || e.status === 'ONLINE').length,
        domainDistribution
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Emergency District Notifications
export const broadcastEmergencyAlert = async (req, res) => {
  try {
    const { title, district, severity, message, affectedCrops } = req.body;
    if (!title || !district || !message) {
      return res.status(400).json({ success: false, message: 'Title, district, and message are required.' });
    }

    const alertCode = 'EMG-' + Math.floor(100000 + Math.random() * 900000);
    const newAlert = await localDb.emergency_alerts.create({
      alertCode,
      title: title.trim(),
      district: district.trim(),
      severity: severity || 'Critical Alert',
      message: message.trim(),
      affectedCrops: affectedCrops ? affectedCrops.trim() : 'All Crops',
      sentBy: req.user?.fullName || req.user?.username || 'AgriSaarthi Emergency Control Room',
      createdAt: new Date().toISOString(),
      active: true
    });

    res.status(200).json({
      success: true,
      message: `Emergency alert broadcasted successfully to ${district} district farmers.`,
      data: newAlert
    });
  } catch (error) {
    console.error('broadcastEmergencyAlert error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getEmergencyAlerts = async (req, res) => {
  try {
    const { district } = req.query;
    let alerts = await localDb.emergency_alerts.find({});
    alerts = alerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (district && district !== 'All' && district !== 'All Districts') {
      alerts = alerts.filter(a =>
        a.district === 'All Districts' ||
        (a.district && a.district.toLowerCase() === district.toLowerCase())
      );
    }
    res.status(200).json({ success: true, count: alerts.length, data: alerts });
  } catch (error) {
    console.error('getEmergencyAlerts error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteEmergencyAlert = async (req, res) => {
  try {
    const { id } = req.params;
    await localDb.emergency_alerts.deleteOne({ id });
    res.status(200).json({ success: true, message: 'Emergency alert removed successfully' });
  } catch (error) {
    console.error('deleteEmergencyAlert error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


