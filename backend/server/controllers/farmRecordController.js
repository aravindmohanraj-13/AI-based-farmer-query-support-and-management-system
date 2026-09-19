import { getFarmRecordDb } from '../models/FarmRecord.js';

export const getMyRecords = async (req, res) => {
  try {
    const user_id = req.user.id;
    const RecordDb = getFarmRecordDb();
    const records = await RecordDb.find({ user_id });
    res.status(200).json({ success: true, count: records.length, data: records });
  } catch (error) {
    console.error('getMyRecords error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createRecord = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { cropName, landArea, soilType, location, plantingDate, harvestDate, activity, status, notes, yield: cropYield } = req.body;

    if (!cropName || !landArea) {
      return res.status(400).json({ success: false, message: 'Crop Name and Land Area are required' });
    }

    const RecordDb = getFarmRecordDb();
    const newRecord = {
      id: 'rec_' + Math.random().toString(36).substring(2, 9),
      user_id,
      cropName,
      landArea: parseFloat(landArea) || 0,
      soilType: soilType || '',
      location: location || '',
      plantingDate: plantingDate || '',
      harvestDate: harvestDate || '',
      activity: activity || '',
      status: status || 'Vegetative',
      notes: notes || '',
      yield: parseFloat(cropYield) || 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await RecordDb.create(newRecord);
    res.status(201).json({ success: true, message: 'Farm record created successfully!', data: newRecord });
  } catch (error) {
    console.error('createRecord error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const RecordDb = getFarmRecordDb();

    const record = await RecordDb.findOne({ id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    if (record.user_id !== user_id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this record' });
    }

    const { cropName, landArea, soilType, location, plantingDate, harvestDate, activity, status, notes, yield: cropYield } = req.body;

    const updatedData = {
      cropName: cropName !== undefined ? cropName : record.cropName,
      landArea: landArea !== undefined ? parseFloat(landArea) || 0 : record.landArea,
      soilType: soilType !== undefined ? soilType : record.soilType,
      location: location !== undefined ? location : record.location,
      plantingDate: plantingDate !== undefined ? plantingDate : record.plantingDate,
      harvestDate: harvestDate !== undefined ? harvestDate : record.harvestDate,
      activity: activity !== undefined ? activity : record.activity,
      status: status !== undefined ? status : record.status,
      notes: notes !== undefined ? notes : record.notes,
      yield: cropYield !== undefined ? parseFloat(cropYield) || 0 : record.yield,
      updatedAt: new Date()
    };

    await RecordDb.findByIdAndUpdate(id, updatedData);
    res.status(200).json({ success: true, message: 'Farm record updated successfully!' });
  } catch (error) {
    console.error('updateRecord error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const RecordDb = getFarmRecordDb();

    const record = await RecordDb.findOne({ id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    if (record.user_id !== user_id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this record' });
    }

    await RecordDb.deleteOne({ id });
    res.status(200).json({ success: true, message: 'Farm record deleted successfully!' });
  } catch (error) {
    console.error('deleteRecord error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
