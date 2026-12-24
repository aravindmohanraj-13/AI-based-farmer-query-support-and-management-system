import { getSeedDb } from '../models/Seed.js';

export const getSeeds = async (req, res) => {
  try {
    const qParam = (req.query.search || req.query.q || '').trim().toLowerCase();
    const cropParam = (req.query.crop || '').trim().toLowerCase();
    const varietyParam = (req.query.variety || '').trim().toLowerCase();
    const districtParam = (req.query.district || '').trim().toLowerCase();
    const sourceTypeParam = (req.query.sourceType || req.query.source_type || req.query.sourcetype || '').trim().toLowerCase();
    const verifiedParam = req.query.verified;
    const page = req.query.page || 1;
    const limit = req.query.limit || 100;

    const SeedDb = getSeedDb();
    const allSeeds = await SeedDb.find({});

    let filtered = allSeeds;

    // Search keyword across multiple fields
    if (qParam) {
      filtered = filtered.filter(s => 
        (s.cropName || '').toLowerCase().includes(qParam) ||
        (s.varietyName || '').toLowerCase().includes(qParam) ||
        (s.sourceName || '').toLowerCase().includes(qParam) ||
        (s.location || '').toLowerCase().includes(qParam) ||
        (s.district || '').toLowerCase().includes(qParam) ||
        (s.brand || '').toLowerCase().includes(qParam) ||
        (s.seedType || '').toLowerCase().includes(qParam)
      );
    }

    // Filter by Crop
    if (cropParam && cropParam !== 'all' && cropParam !== 'all crops') {
      filtered = filtered.filter(s => (s.cropName || '').trim().toLowerCase() === cropParam);
    }

    // Filter by Variety
    if (varietyParam) {
      filtered = filtered.filter(s => (s.varietyName || '').toLowerCase().includes(varietyParam));
    }

    // Filter by Kerala District (matching any of 14 districts)
    if (districtParam && districtParam !== 'all' && !districtParam.includes('all 14')) {
      filtered = filtered.filter(s => (s.district || '').trim().toLowerCase() === districtParam);
    }

    // Filter by Source Type (Government / Private)
    if (sourceTypeParam && sourceTypeParam !== 'all') {
      filtered = filtered.filter(s => (s.sourceType || '').trim().toLowerCase() === sourceTypeParam);
    }

    // Filter by Verified status
    if (verifiedParam !== undefined && verifiedParam !== '') {
      const isVer = verifiedParam === 'true' || verifiedParam === '1' || verifiedParam === true;
      filtered = filtered.filter(s => Boolean(s.verified) === isVer);
    }

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, parseInt(limit, 10) || 50);
    const startIndex = (pageNum - 1) * pageSize;
    const paginated = filtered.slice(startIndex, startIndex + pageSize);

    res.status(200).json({
      success: true,
      total,
      count: paginated.length,
      page: pageNum,
      totalPages: Math.ceil(total / pageSize),
      data: paginated
    });
  } catch (error) {
    console.error('getSeeds error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSeedById = async (req, res) => {
  try {
    const { id } = req.params;
    const SeedDb = getSeedDb();
    const seed = await SeedDb.findById(id);

    if (!seed) {
      return res.status(404).json({ success: false, message: 'Seed source not found' });
    }

    res.status(200).json({ success: true, data: seed });
  } catch (error) {
    console.error('getSeedById error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createSeed = async (req, res) => {
  try {
    const {
      cropName,
      varietyName,
      seedType = 'Certified Seed',
      brand = '',
      sourceType = 'Government',
      sourceName,
      district,
      location = '',
      address = '',
      price = null,
      priceUnit = 'kg',
      quantityAvailable = null,
      stockStatus = 'VERIFY',
      phone = null,
      whatsapp = null,
      verified = false
    } = req.body;

    if (!cropName || !varietyName || !sourceName || !district) {
      return res.status(400).json({
        success: false,
        message: 'cropName, varietyName, sourceName, and district are required fields.'
      });
    }

    const SeedDb = getSeedDb();
    const newId = 'SEED-KL-' + Date.now();
    const isVerified = Boolean(verified);

    const newSeed = await SeedDb.create({
      id: newId,
      cropName: cropName.trim(),
      varietyName: varietyName.trim(),
      seedType: seedType.trim(),
      brand: brand.trim(),
      sourceType: sourceType.trim(),
      sourceName: sourceName.trim(),
      district: district.trim(),
      location: location.trim(),
      address: address.trim(),
      price: price ? parseFloat(price) : null,
      priceUnit: priceUnit.trim(),
      quantityAvailable: quantityAvailable ? String(quantityAvailable).trim() : null,
      stockStatus: stockStatus || 'VERIFY',
      phone: phone ? String(phone).trim() : null,
      whatsapp: whatsapp ? String(whatsapp).trim() : null,
      verified: isVerified ? 1 : 0,
      lastVerified: isVerified ? new Date().toISOString() : null
    });

    res.status(201).json({
      success: true,
      message: 'Seed source registered successfully',
      data: newSeed
    });
  } catch (error) {
    console.error('createSeed error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSeed = async (req, res) => {
  try {
    const { id } = req.params;
    const SeedDb = getSeedDb();
    const existing = await SeedDb.findById(id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Seed source not found' });
    }

    const updateData = { ...req.body };
    delete updateData.id;
    delete updateData._id;

    if (updateData.verified !== undefined) {
      updateData.verified = updateData.verified ? 1 : 0;
      if (updateData.verified) {
        updateData.lastVerified = new Date().toISOString();
      }
    }

    const updated = await SeedDb.findByIdAndUpdate(id, updateData);

    res.status(200).json({
      success: true,
      message: 'Seed source updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('updateSeed error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSeed = async (req, res) => {
  try {
    const { id } = req.params;
    const SeedDb = getSeedDb();
    const existing = await SeedDb.findById(id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Seed source not found' });
    }

    await SeedDb.deleteOne({ id });
    res.status(200).json({ success: true, message: 'Seed source removed successfully' });
  } catch (error) {
    console.error('deleteSeed error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
