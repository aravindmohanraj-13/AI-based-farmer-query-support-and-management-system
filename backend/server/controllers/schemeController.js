import { getGovernmentSchemeDb } from '../models/GovernmentScheme.js';
import { getSchemeApplicationDb } from '../models/SchemeApplication.js';

export const getAllSchemes = async (req, res) => {
  try {
    const SchemeDb = getGovernmentSchemeDb();
    const schemes = await SchemeDb.find({});
    res.status(200).json({ success: true, count: schemes.length, data: schemes });
  } catch (error) {
    console.error('getAllSchemes error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSchemeById = async (req, res) => {
  try {
    const { id } = req.params;
    const SchemeDb = getGovernmentSchemeDb();
    const scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }
    res.status(200).json({ success: true, data: scheme });
  } catch (error) {
    console.error('getSchemeById error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const applyScheme = async (req, res) => {
  try {
    const { scheme_id, details } = req.body;
    const user_id = req.user.id;

    if (!scheme_id) {
      return res.status(400).json({ success: false, message: 'Scheme ID is required' });
    }

    const SchemeDb = getGovernmentSchemeDb();
    const scheme = await SchemeDb.findOne({ id: scheme_id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    const ApplicationDb = getSchemeApplicationDb();
    
    // Check if already applied
    const existing = await ApplicationDb.findOne({ scheme_id, user_id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already applied for this scheme.' });
    }

    const newApp = {
      id: 'app_' + Math.random().toString(36).substring(2, 9),
      scheme_id,
      user_id,
      status: 'Pending',
      details: details || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await ApplicationDb.create(newApp);
    res.status(201).json({ success: true, message: 'Application submitted successfully!', data: newApp });
  } catch (error) {
    console.error('applyScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyApplications = async (req, res) => {
  try {
    const user_id = req.user.id;
    const ApplicationDb = getSchemeApplicationDb();
    const SchemeDb = getGovernmentSchemeDb();

    const apps = await ApplicationDb.find({ user_id });
    const enriched = [];

    for (const app of apps) {
      const scheme = await SchemeDb.findOne({ id: app.scheme_id });
      enriched.push({
        ...app,
        schemeName: scheme ? scheme.name : 'Unknown Scheme'
      });
    }

    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    console.error('getMyApplications error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createScheme = async (req, res) => {
  try {
    const { name, description, eligibility, benefits, required_documents, instructions } = req.body;
    if (!name || !description) {
      return res.status(400).json({ success: false, message: 'Scheme name and description are required' });
    }

    const SchemeDb = getGovernmentSchemeDb();
    const newScheme = {
      id: 'scheme_' + Math.random().toString(36).substring(2, 9),
      name,
      description,
      eligibility: eligibility || '',
      benefits: benefits || '',
      required_documents: required_documents || '',
      instructions: instructions || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await SchemeDb.create(newScheme);
    res.status(201).json({ success: true, message: 'Scheme created successfully!', data: newScheme });
  } catch (error) {
    console.error('createScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, eligibility, benefits, required_documents, instructions } = req.body;

    const SchemeDb = getGovernmentSchemeDb();
    const scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await SchemeDb.updateOne({ id }, {
      name: name !== undefined ? name : scheme.name,
      description: description !== undefined ? description : scheme.description,
      eligibility: eligibility !== undefined ? eligibility : scheme.eligibility,
      benefits: benefits !== undefined ? benefits : scheme.benefits,
      required_documents: required_documents !== undefined ? required_documents : scheme.required_documents,
      instructions: instructions !== undefined ? instructions : scheme.instructions,
      updatedAt: new Date()
    });

    res.status(200).json({ success: true, message: 'Scheme updated successfully!' });
  } catch (error) {
    console.error('updateScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const SchemeDb = getGovernmentSchemeDb();

    const scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await SchemeDb.deleteOne({ id });
    res.status(200).json({ success: true, message: 'Scheme deleted successfully!' });
  } catch (error) {
    console.error('deleteScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSchemeApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const ApplicationDb = getSchemeApplicationDb();

    // Check if the application exists and belongs to the authenticated user
    const app = await ApplicationDb.findOne({ id, user_id });
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found or unauthorized' });
    }

    await ApplicationDb.deleteOne({ id, user_id });
    res.status(200).json({ success: true, message: 'Application deleted successfully!' });
  } catch (error) {
    console.error('deleteSchemeApplication error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
