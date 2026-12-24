import { getCropDb } from '../models/Crop.js';
import { getCropOrderDb } from '../models/CropOrder.js';

// GET /api/crops
export const getCrops = async (req, res) => {
  try {
    const CropDb = getCropDb();
    
    // Fetch all crops and perform filtering in-memory to support both Mongo and local JSON DB
    let crops = await CropDb.find({});

    const { cropName, location, minPrice, maxPrice, sellerId, excludeSellerId } = req.query;

    if (sellerId) {
      crops = crops.filter(c => String(c.sellerId) === String(sellerId));
    }
    if (excludeSellerId) {
      crops = crops.filter(c => String(c.sellerId) !== String(excludeSellerId));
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

    // Ensure totalAmount and status are present for each crop listing
    crops = crops.map(c => ({
      ...c,
      totalAmount: c.totalAmount || Math.round((parseFloat(c.quantity) || 0) * (parseFloat(c.price) || 0) * 100) / 100,
      status: c.status || 'available'
    }));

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

    const enhancedCrop = {
      ...crop,
      totalAmount: crop.totalAmount || Math.round((parseFloat(crop.quantity) || 0) * (parseFloat(crop.price) || 0) * 100) / 100,
      status: crop.status || 'available'
    };

    res.status(200).json({ success: true, data: enhancedCrop });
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

    const qtyNum = parseFloat(quantity) || 0;
    const priceNum = parseFloat(price) || 0;
    const totalAmount = Math.round(qtyNum * priceNum * 100) / 100;

    const CropDb = getCropDb();
    const newCrop = await CropDb.create({
      sellerId: req.user.id,
      sellerName: req.user.name,
      cropName,
      quantity,
      price: priceNum,
      unit: unit || 'kg',
      totalAmount,
      status: 'available',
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

    const { cropName, quantity, price, unit, location, description, phone, whatsapp, status } = req.body;

    const qtyVal = quantity || crop.quantity;
    const priceVal = price ? Number(price) : crop.price;
    const totalAmount = Math.round((parseFloat(qtyVal) || 0) * (parseFloat(priceVal) || 0) * 100) / 100;

    let updateData = {
      cropName: cropName || crop.cropName,
      quantity: qtyVal,
      price: priceVal,
      totalAmount,
      status: status || crop.status || 'available',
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

// POST /api/crops/orders - Place a crop order (buyer purchasing crop)
export const createCropOrder = async (req, res) => {
  try {
    const { cropId, quantity, buyerPhone, buyerAddress, paymentMethod, notes } = req.body;
    
    if (!cropId || !quantity) {
      return res.status(400).json({ success: false, message: 'Crop ID and quantity are required' });
    }

    const orderQty = parseFloat(quantity);
    if (isNaN(orderQty) || orderQty <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid quantity ordered' });
    }

    const CropDb = getCropDb();
    const crop = await CropDb.findById(cropId);

    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop listing not found' });
    }

    // Prevent seller from buying their own crop
    if (String(crop.sellerId) === String(req.user.id) || (crop.sellerName && req.user.name && crop.sellerName.toLowerCase() === req.user.name.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Farmers cannot purchase their own listed crops' });
    }

    const availableQty = parseFloat(crop.quantity) || 0;
    if (orderQty > availableQty) {
      return res.status(400).json({ 
        success: false, 
        message: `Only ${availableQty} ${crop.unit || 'kg'} available in stock` 
      });
    }

    const unitPrice = parseFloat(crop.price) || 0;
    const totalRevenue = Math.round(orderQty * unitPrice * 100) / 100;
    const newAvailableQty = Math.max(0, Math.round((availableQty - orderQty) * 100) / 100);
    const prevSoldQty = parseFloat(crop.soldQuantity) || 0;
    const newSoldQty = Math.round((prevSoldQty + orderQty) * 100) / 100;

    // Update crop stock and status
    const newStatus = newAvailableQty <= 0 ? 'sold_out' : 'available';
    await CropDb.findByIdAndUpdate(cropId, {
      quantity: newAvailableQty,
      soldQuantity: newSoldQty,
      status: newStatus,
      totalAmount: Math.round(newAvailableQty * unitPrice * 100) / 100
    });

    const CropOrderDb = getCropOrderDb();
    const order = await CropOrderDb.create({
      cropId: String(crop._id || crop.id),
      cropName: crop.cropName,
      sellerId: String(crop.sellerId),
      sellerName: crop.sellerName,
      sellerPhone: crop.phone || crop.whatsapp || '',
      buyerId: String(req.user.id),
      buyerName: req.user.name || 'Verified Buyer',
      buyerPhone: buyerPhone || req.user.phone || '',
      buyerAddress: buyerAddress || '',
      quantity: orderQty,
      quantitySold: orderQty,
      unit: crop.unit || 'kg',
      pricePerUnit: unitPrice,
      totalAmount: totalRevenue,
      totalRevenue: totalRevenue,
      paymentMethod: paymentMethod || 'Direct Farmer Settlement / Cash on Delivery',
      paymentStatus: 'PAID',
      orderStatus: 'COMPLETED',
      saleType: 'online_marketplace',
      notes: notes || 'Direct order via AgriSaarthi Marketplace'
    });

    res.status(201).json({
      success: true,
      data: order,
      message: `Successfully ordered ${orderQty} ${crop.unit || 'kg'} of ${crop.cropName}!`
    });
  } catch (error) {
    console.error('createCropOrder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/crops/seller/sales - Get farmer's sales, sold kg, buyer details, and total revenue
export const getSellerSales = async (req, res) => {
  try {
    const CropOrderDb = getCropOrderDb();
    const CropDb = getCropDb();

    const sellerId = String(req.user.id);
    const sellerName = req.user.name ? req.user.name.toLowerCase() : '';

    // Fetch all orders
    const allOrders = await CropOrderDb.find({});
    
    // Filter orders matching seller ID or seller Name
    const orders = allOrders.filter(o => 
      String(o.sellerId) === sellerId ||
      (o.sellerName && sellerName && o.sellerName.toLowerCase() === sellerName)
    );

    // Sort by latest first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Calculate aggregated metrics
    let totalRevenue = 0;
    let totalQuantitySold = 0;
    const cropBreakdown = {};

    orders.forEach(o => {
      const amt = parseFloat(o.totalRevenue ?? o.totalAmount) || 0;
      const qty = parseFloat(o.quantitySold ?? o.quantity) || 0;
      totalRevenue += amt;
      totalQuantitySold += qty;

      const cName = o.cropName || 'Farm Crop';
      if (!cropBreakdown[cName]) {
        cropBreakdown[cName] = {
          cropName: cName,
          quantitySold: 0,
          revenue: 0,
          ordersCount: 0,
          unit: o.unit || 'kg'
        };
      }
      cropBreakdown[cName].quantitySold += qty;
      cropBreakdown[cName].revenue += amt;
      cropBreakdown[cName].ordersCount += 1;
    });

    totalRevenue = Math.round(totalRevenue * 100) / 100;
    totalQuantitySold = Math.round(totalQuantitySold * 100) / 100;

    // Also get farmer's active crop listings to see in-stock quantity vs sold quantity
    const allCrops = await CropDb.find({});
    const myCrops = allCrops.filter(c => 
      String(c.sellerId) === sellerId ||
      (c.sellerName && sellerName && c.sellerName.toLowerCase() === sellerName)
    );

    res.status(200).json({
      success: true,
      data: {
        orders: orders.map(o => ({
          ...o,
          quantitySold: parseFloat(o.quantitySold ?? o.quantity) || 0,
          totalRevenue: parseFloat(o.totalRevenue ?? o.totalAmount) || 0
        })),
        summary: {
          totalRevenue,
          totalQuantitySold,
          totalOrders: orders.length,
          cropBreakdown: Object.values(cropBreakdown),
          activeListingsCount: myCrops.length
        },
        myCrops
      }
    });
  } catch (error) {
    console.error('getSellerSales error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/crops/seller/record-sale - Record direct/offline farmer sale with buyer details
export const recordManualSale = async (req, res) => {
  try {
    const { cropId, cropName, quantitySold, pricePerUnit, buyerName, buyerPhone, buyerAddress, paymentMethod, notes } = req.body;

    const qty = parseFloat(quantitySold);
    const price = parseFloat(pricePerUnit);

    if (isNaN(qty) || qty <= 0 || isNaN(price) || price <= 0) {
      return res.status(400).json({ success: false, message: 'Valid quantity and price are required' });
    }

    if (!buyerName || !buyerPhone) {
      return res.status(400).json({ success: false, message: 'Buyer name and phone number are required' });
    }

    const CropDb = getCropDb();
    let crop = null;
    let actualCropName = cropName || 'Direct Farm Produce';
    let unit = 'kg';

    if (cropId) {
      crop = await CropDb.findById(cropId);
      if (crop) {
        actualCropName = crop.cropName;
        unit = crop.unit || 'kg';
        const currentQty = parseFloat(crop.quantity) || 0;
        const newQty = Math.max(0, Math.round((currentQty - qty) * 100) / 100);
        const prevSold = parseFloat(crop.soldQuantity) || 0;
        const newSold = Math.round((prevSold + qty) * 100) / 100;
        const newStatus = newQty <= 0 ? 'sold_out' : 'available';

        await CropDb.findByIdAndUpdate(cropId, {
          quantity: newQty,
          soldQuantity: newSold,
          status: newStatus,
          totalAmount: Math.round(newQty * (parseFloat(crop.price) || price) * 100) / 100
        });
      }
    }

    const totalRevenue = Math.round(qty * price * 100) / 100;
    const CropOrderDb = getCropOrderDb();

    const newSale = await CropOrderDb.create({
      id: `SALE-${Date.now().toString().slice(-6)}`,
      cropId: crop ? String(crop._id || crop.id) : '',
      cropName: actualCropName,
      sellerId: String(req.user.id),
      sellerName: req.user.name,
      sellerPhone: req.user.phone || '',
      buyerId: 'offline_direct_buyer',
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      buyerAddress: buyerAddress ? buyerAddress.trim() : 'Local Direct Delivery',
      quantity: qty,
      quantitySold: qty,
      unit: unit,
      pricePerUnit: price,
      totalAmount: totalRevenue,
      totalRevenue: totalRevenue,
      paymentMethod: paymentMethod || 'Direct Cash / Mandi Settlement',
      paymentStatus: 'PAID',
      orderStatus: 'COMPLETED',
      saleType: 'direct_offline',
      notes: notes || 'Direct farmer sale recorded at farm'
    });

    res.status(201).json({
      success: true,
      data: newSale,
      message: `Sale of ${qty} ${unit} to ${buyerName} recorded successfully!`
    });
  } catch (error) {
    console.error('recordManualSale error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

