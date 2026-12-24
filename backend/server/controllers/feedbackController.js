import { getFeedbackDb } from '../models/Feedback.js';

export const submitFeedback = async (req, res) => {
  try {
    const { name, email, phone, message, category, rating, role } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required' });
    }

    const FeedbackDb = getFeedbackDb();
    const newFeedback = {
      id: 'fb_' + Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      email: email.trim(),
      phone: phone ? phone.trim() : '',
      role: role || (req.user?.role === 'expert' ? 'Expert' : 'Farmer'),
      category: category || 'General Feedback',
      rating: rating ? Number(rating) : null,
      message: message.trim(),
      status: 'pending',
      resolution: ''
    };

    await FeedbackDb.create(newFeedback);
    res.status(201).json({ success: true, message: 'Feedback submitted successfully!', data: newFeedback });
  } catch (error) {
    console.error('submitFeedback error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFeedbacks = async (req, res) => {
  try {
    const FeedbackDb = getFeedbackDb();
    const feedbacks = await FeedbackDb.find({});
    // Sort by createdAt descending
    const sorted = [...feedbacks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json({ success: true, count: sorted.length, data: sorted });
  } catch (error) {
    console.error('getFeedbacks error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resolveFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolution } = req.body;
    if (!resolution) {
      return res.status(400).json({ success: false, message: 'Resolution text is required' });
    }

    const FeedbackDb = getFeedbackDb();
    const feedback = await FeedbackDb.findOne({ id });
    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    const updated = await FeedbackDb.findByIdAndUpdate(id, {
      status: 'resolved',
      resolution
    });

    res.status(200).json({ success: true, message: 'Feedback resolved successfully', data: updated });
  } catch (error) {
    console.error('resolveFeedback error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
