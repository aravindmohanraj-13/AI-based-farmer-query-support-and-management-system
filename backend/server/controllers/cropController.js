import { getCropDb } from '../models/Crop.js';

// GET /api/crops
export const getCrops = async (req, res) => {
  try {
    const CropDb = getCropDb();
    
    // Fetch all crops and perform filtering in-memory to support both Mongo and local JSON DB
    let crops = await CropDb.find({});

    const { cropName, location, minPrice, maxPrice, sellerId } = req.query;

    if (sellerId) {
      crops = crops.filter(c => String(c.sellerId) === String(sellerId));
    }
    if (cropName) {
      const searchStr = cropName.toLowerCase();
      crops = crops.filter(c => c.cropName.toLowerCase().includes(searchStr));
    }
    if (location) {
      const searchStr = location.toLowerCase();
      crops = crops.filter(c => c.location.toLowerCase().includes(searchStr));
    }
    if (minPrice) {
      crops = crops.filter(c => Number(c.price) >= Number(minPrice));
    }
    if (maxPrice) {
      crops = crops.filter(c => Number(c.price) <= Number(maxPrice));
    }

    // Sort by latest first
    crops.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({ success: true, data: crops });
  } catch (error) {
    console.error('getCrops error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/crops/:id
export const getCropById = async (req, res) => {
  try {
    const CropDb = getCropDb();
    const crop = await CropDb.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    res.status(200).json({ success: true, data: crop });
  } catch (error) {
    console.error('getCropById error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/crops
export const createCrop = async (req, res) => {
  try {
    const { cropName, quantity, price, unit, location, description, phone, whatsapp } = req.body;
    
    if (!cropName || !quantity || !price || !location || !phone || !whatsapp) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    const CropDb = getCropDb();
    const newCrop = await CropDb.create({
      sellerId: req.user.id,
      sellerName: req.user.name,
      cropName,
      quantity,
      price: Number(price),
      unit: unit || 'kg',
      location,
      description: description || '',
      image: imageUrl,
      phone,
      whatsapp,
      buyerInterest: []
    });

    res.status(201).json({ success: true, data: newCrop, message: 'Crop listed successfully!' });
  } catch (error) {
    console.error('createCrop error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/crops/:id
export const updateCrop = async (req, res) => {
  try {
    const CropDb = getCropDb();
    const crop = await CropDb.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    // Verify ownership
    if (String(crop.sellerId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to update this listing' });
    }

    const { cropName, quantity, price, unit, location, description, phone, whatsapp } = req.body;

    let updateData = {
      cropName: cropName || crop.cropName,
      quantity: quantity || crop.quantity,
      price: price ? Number(price) : crop.price,
      unit: unit || crop.unit,
      location: location || crop.location,
      description: description !== undefined ? description : crop.description,
      phone: phone || crop.phone,
      whatsapp: whatsapp || crop.whatsapp
    };

    if (req.file) {
      updateData.image = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    const updatedCrop = await CropDb.findByIdAndUpdate(req.params.id, updateData, { new: true });

    res.status(200).json({ success: true, data: updatedCrop, message: 'Listing updated successfully!' });
  } catch (error) {
    console.error('updateCrop error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/crops/:id
export const deleteCrop = async (req, res) => {
  try {
    const CropDb = getCropDb();
    const crop = await CropDb.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    // Verify ownership
    if (String(crop.sellerId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to delete this listing' });
    }

    // Delete listing
    await CropDb.deleteMany({ _id: req.params.id });

    res.status(200).json({ success: true, message: 'Listing deleted successfully!' });
  } catch (error) {
    console.error('deleteCrop error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/crops/:id/interest
export const expressInterest = async (req, res) => {
  try {
    const CropDb = getCropDb();
    const crop = await CropDb.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    const { buyerPhone, message } = req.body;

    const interest = {
      buyerId: req.user.id,
      buyerName: req.user.name,
      buyerPhone: buyerPhone || '',
      message: message || 'I am interested in your crop listing.',
      createdAt: new Date().toISOString()
    };

    const buyerInterestList = [...(crop.buyerInterest || [])];
    buyerInterestList.push(interest);

    const updatedCrop = await CropDb.findByIdAndUpdate(
      req.params.id, 
      { buyerInterest: buyerInterestList },
      { new: true }
    );

    res.status(200).json({ success: true, data: updatedCrop, message: 'Interest expressed successfully!' });
  } catch (error) {
    console.error('expressInterest error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
