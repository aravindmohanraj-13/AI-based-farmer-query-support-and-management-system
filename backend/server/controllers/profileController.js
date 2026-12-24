import bcrypt from 'bcryptjs';
import { getUserDb } from '../models/User.js';
import { getFarmerDb } from '../models/Farmer.js';
import { getExpertDb } from '../models/Expert.js';
import { getAdminDb } from '../models/Admin.js';
import { buildUploadUrl } from '../utils/urlHelper.js';

// GET /api/profile
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const UserDb = getUserDb();
    const user = await UserDb.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profileData = {
      id: user.id || user._id.toString(),
      fullName: user.fullName,
      username: user.username,
      phone: user.phone,
      email: user.email || '',
      role: user.role,
      language: user.language || 'en',
      profileImage: user.profileImage || '',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    if (user.role === 'admin') {
      const AdminDb = getAdminDb();
      const adminProfile = await AdminDb.findOne({ userId: profileData.id });
      profileData = {
        ...profileData,
        adminId: adminProfile ? adminProfile.adminId : 'ADM-UNKNOWN',
        department: adminProfile ? adminProfile.department : 'System Administration',
        state: 'Kerala', // Default system state
        lastLogin: user.updatedAt // Mimic last login
      };
    } else if (user.role === 'expert') {
      const ExpertDb = getExpertDb();
      const expertProfile = await ExpertDb.findOne({ userId: profileData.id });
      profileData = {
        ...profileData,
        expertId: expertProfile ? expertProfile.expertId : 'EXP-UNKNOWN',
        specialization: expertProfile ? expertProfile.specialization : 'Crop Specialist',
        district: expertProfile ? expertProfile.district : user.district,
        experience: expertProfile ? expertProfile.experience : '0 years',
        availability: expertProfile ? expertProfile.availability : true,
        assignedQueries: expertProfile ? expertProfile.assignedQueries : 0,
        resolvedQueries: expertProfile ? expertProfile.resolvedQueries : 0
      };
    } else {
      // farmer
      const FarmerDb = getFarmerDb();
      const farmerProfile = await FarmerDb.findOne({ userId: profileData.id });
      profileData = {
        ...profileData,
        farmerId: farmerProfile ? farmerProfile.farmerId : 'FMR-UNKNOWN',
        district: farmerProfile ? farmerProfile.district : user.district,
        state: farmerProfile ? farmerProfile.state : 'Kerala',
        village: farmerProfile ? farmerProfile.village : '',
        farmSize: farmerProfile ? farmerProfile.farmSize : '0',
        primaryCrop: farmerProfile ? farmerProfile.primaryCrop : '',
        mailingAddress: farmerProfile ? farmerProfile.mailingAddress : '',
        soilType: farmerProfile ? farmerProfile.soilType : 'Loamy',
        irrigationType: farmerProfile ? farmerProfile.irrigationType : 'Well',
        farmingExperience: farmerProfile ? farmerProfile.farmingExperience : '0',
        onboardingCompleted: !!user.onboardingCompleted,
        profile_completed: !!user.onboardingCompleted,
        isProfileCompleted: !!user.onboardingCompleted
      };
    }

    res.status(200).json({ success: true, data: profileData });
  } catch (error) {
    console.error('getProfile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/profile
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const UserDb = getUserDb();
    const user = await UserDb.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const {
      fullName,
      phone,
      email,
      language,
      profileImage,
      // expert fields
      availability,
      // farmer fields
      village,
      farmSize,
      primaryCrop,
      mailingAddress,
      district,
      state,
      soilType,
      irrigationType,
      farmingExperience
    } = req.body;

    // Role-specific editable fields updates
    if (user.role === 'admin') {
      await UserDb.findByIdAndUpdate(userId, {
        fullName: fullName !== undefined ? fullName : user.fullName,
        phone: phone !== undefined ? phone : user.phone,
        email: email !== undefined ? email : user.email,
        language: language !== undefined ? language : user.language,
        profileImage: profileImage !== undefined ? profileImage : user.profileImage
      });
    } else if (user.role === 'expert') {
      await UserDb.findByIdAndUpdate(userId, {
        phone: phone !== undefined ? phone : user.phone,
        email: email !== undefined ? email : user.email,
        language: language !== undefined ? language : user.language,
        profileImage: profileImage !== undefined ? profileImage : user.profileImage
      });

      const ExpertDb = getExpertDb();
      const expertProfile = await ExpertDb.findOne({ userId });
      if (expertProfile) {
        await ExpertDb.findByIdAndUpdate(expertProfile.id, {
          availability: availability !== undefined ? availability : expertProfile.availability
        });
      }
    } else {
      // farmer
      await UserDb.findByIdAndUpdate(userId, {
        fullName: fullName !== undefined ? fullName : user.fullName,
        phone: phone !== undefined ? phone : user.phone,
        email: email !== undefined ? email : user.email,
        language: language !== undefined ? language : user.language,
        profileImage: profileImage !== undefined ? profileImage : user.profileImage,
        district: district !== undefined ? district : user.district
      });

      const FarmerDb = getFarmerDb();
      const farmerProfile = await FarmerDb.findOne({ userId });
      if (farmerProfile) {
        await FarmerDb.findByIdAndUpdate(farmerProfile.id, {
          village: village !== undefined ? village : farmerProfile.village,
          farmSize: farmSize !== undefined ? farmSize : farmerProfile.farmSize,
          primaryCrop: primaryCrop !== undefined ? primaryCrop : farmerProfile.primaryCrop,
          mailingAddress: mailingAddress !== undefined ? mailingAddress : farmerProfile.mailingAddress,
          district: district !== undefined ? district : farmerProfile.district,
          state: state !== undefined ? state : farmerProfile.state,
          soilType: soilType !== undefined ? soilType : farmerProfile.soilType,
          irrigationType: irrigationType !== undefined ? irrigationType : farmerProfile.irrigationType,
          farmingExperience: farmingExperience !== undefined ? farmingExperience : farmerProfile.farmingExperience
        });
      }
    }

    res.status(200).json({ success: true, message: 'Profile updated successfully.' });
  } catch (error) {
    console.error('updateProfile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/profile/change-password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const UserDb = getUserDb();
    const user = await UserDb.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await UserDb.findByIdAndUpdate(userId, { password: hashedPassword });

    res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('changePassword error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/profile/upload-image
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded' });
    }
    const fileUrl = buildUploadUrl(req, req.file.filename);
    
    // Save to user model
    const UserDb = getUserDb();
    await UserDb.findByIdAndUpdate(req.user.id, { profileImage: fileUrl });

    res.status(200).json({ success: true, url: fileUrl, message: 'Profile image updated successfully.' });
  } catch (error) {
    console.error('uploadImage error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/profile/onboard
export const onboardFarmer = async (req, res) => {
  try {
    const userId = req.user.id;
    const UserDb = getUserDb();
    
    const {
      farmSize,
      soilType,
      primaryCrop,
      district,
      state,
      irrigationType,
      farmingExperience
    } = req.body;

    await UserDb.findByIdAndUpdate(userId, {
      onboardingCompleted: true,
      district: district
    });

    const FarmerDb = getFarmerDb();
    const farmerProfile = await FarmerDb.findOne({ userId });
    if (farmerProfile) {
      await FarmerDb.findByIdAndUpdate(farmerProfile.id, {
        farmSize,
        soilType,
        primaryCrop,
        district,
        state,
        irrigationType,
        farmingExperience
      });
    } else {
      await FarmerDb.create({
        userId,
        farmerId: 'FMR-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
        farmSize,
        soilType,
        primaryCrop,
        district,
        state,
        irrigationType,
        farmingExperience
      });
    }
    
    res.status(200).json({ success: true, message: 'Onboarding completed successfully.' });
  } catch (error) {
    console.error('onboardFarmer error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
