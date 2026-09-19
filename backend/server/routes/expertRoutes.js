import express from 'express';
import ExpertRoutingService from '../services/ExpertRoutingService.js';
import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';
import { getFarmerDb } from '../models/Farmer.js';
import { getChatMessageDb } from '../models/ChatMessage.js';
import { getChatNotificationDb } from '../models/ChatNotification.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * POST /api/expert/request
 * Explicit user escalation ("Talk to an Expert")
 */
router.post('/request', async (req, res) => {
  try {
    const result = await ExpertRoutingService.routeQuery(req.body);
    res.status(200).json(result);
  } catch (error) {
    console.error('Expert request routing error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/requests
 * Fetch requests list (filtered by user, expert, or domain)
 */
router.get('/requests', async (req, res) => {
  try {
    const { expertId, userId, domain, status } = req.query;
    const QueryDb = getQueryDb();
    let queries = await QueryDb.find({});

    if (expertId) {
      queries = queries.filter(q => q.assignedExpertId === expertId || q.expert_id === expertId);
    }
    if (userId) {
      queries = queries.filter(q => q.userId === userId || q.user_id === userId || q.farmerId === userId || q.farmer_id === userId);
    }
    if (domain) {
      queries = queries.filter(q => (q.domain || '').toUpperCase() === domain.toUpperCase());
    }
    if (status) {
      queries = queries.filter(q => q.status === status);
    }

    res.status(200).json({ success: true, count: queries.length, data: queries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/requests/:id
 * Fetch single request with complete context
 */
router.get('/requests/:id', async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    res.status(200).json({ success: true, data: query });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/expert/requests/:id/accept
 * Expert accepts request
 */
router.post('/requests/:id/accept', async (req, res) => {
  try {
    const { expertId = 'exp_current' } = req.body;
    const result = await ExpertRoutingService.acceptRequest(req.params.id, expertId);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/expert/requests/:id/message
 * Expert resolves request and sends advisory message
 */
router.post('/requests/:id/message', async (req, res) => {
  try {
    const { expertId = 'exp_current', message = '', response = '' } = req.body;
    const answer = message || response;
    if (!answer) {
      return res.status(400).json({ success: false, message: 'Resolution message is required' });
    }
    const result = await ExpertRoutingService.resolveRequest(req.params.id, expertId, answer);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/available
 * List available experts by domain
 */
router.get('/available', async (req, res) => {
  try {
    const { domain } = req.query;
    const all = await ExpertRoutingService.getAllExperts();
    const filtered = domain 
      ? all.filter(e => (e.domain || '').toUpperCase() === domain.toUpperCase())
      : all;
    res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/profile
 * Get expert profile
 */
router.get('/profile', async (req, res) => {
  try {
    const all = await ExpertRoutingService.getAllExperts();
    res.status(200).json({ success: true, data: all[0] || null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/farmers
 * Fetch list of all registered farmers for chat lists
 */
router.get('/farmers', async (req, res) => {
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
        last_active: user.last_active
      };
    });

    res.status(200).json({ success: true, count: farmers.length, data: farmers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/expert/chat/send
 * Securely send a chat message
 */
router.post('/chat/send', protect, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user.id || req.user._id.toString();

    if (!receiverId || !message) {
      return res.status(400).json({ success: false, message: 'receiverId and message text are required' });
    }

    const ChatMessageDb = getChatMessageDb();
    const newMsg = await ChatMessageDb.create({
      id: 'msg_' + Math.random().toString(36).substring(2, 9) + Date.now(),
      sender_id: senderId,
      receiver_id: receiverId,
      message
    });

    // Create chat notification for recipient
    try {
      const ChatNotificationDb = getChatNotificationDb();
      await ChatNotificationDb.create({
        id: 'notif_' + Math.random().toString(36).substring(2, 9) + Date.now(),
        user_id: receiverId,
        partner_id: senderId,
        message_id: newMsg.id
      });
    } catch (err) {
      console.error('Error creating chat notification:', err.message);
    }

    res.status(201).json({ success: true, data: newMsg });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/chat/history
 * Fetch chat messages between authenticated user and partner user
 */
router.get('/chat/history', protect, async (req, res) => {
  try {
    const { userId } = req.query;
    const myId = req.user.id || req.user._id.toString();

    if (!userId) {
      return res.status(400).json({ success: false, message: 'Partner userId query param is required' });
    }

    const ChatMessageDb = getChatMessageDb();
    const allMsgs = await ChatMessageDb.find({});
    
    const chatHistory = allMsgs.filter(msg => 
      (msg.sender_id === myId && msg.receiver_id === userId) ||
      (msg.sender_id === userId && msg.receiver_id === myId)
    );

    // Sort descending by time (newest to oldest)
    chatHistory.sort((a, b) => new Date(b.createdAt || b.created_at) - new Date(a.createdAt || a.created_at));

    // Clear notifications from this partner when history is viewed
    try {
      const ChatNotificationDb = getChatNotificationDb();
      await ChatNotificationDb.deleteMany({
        user_id: myId,
        partner_id: userId
      });
    } catch (err) {
      console.error('Error clearing chat notifications:', err.message);
    }

    res.status(200).json({ success: true, count: chatHistory.length, data: chatHistory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/chat/conversations
 * Fetch metadata for all conversations involving the current user
 */
router.get('/chat/conversations', protect, async (req, res) => {
  try {
    const myId = req.user.id || req.user._id.toString();
    const ChatMessageDb = getChatMessageDb();
    const allMsgs = await ChatMessageDb.find({});
    
    const myMsgs = allMsgs.filter(m => m.sender_id === myId || m.receiver_id === myId);
    
    const conversationsMap = {};
    for (const msg of myMsgs) {
      const partnerId = msg.sender_id === myId ? msg.receiver_id : msg.sender_id;
      const msgTime = new Date(msg.createdAt || msg.updatedAt || msg.created_at);
      if (!conversationsMap[partnerId] || msgTime > new Date(conversationsMap[partnerId].createdAt)) {
        conversationsMap[partnerId] = {
          lastMessage: msg.message,
          createdAt: msg.createdAt || msg.updatedAt || msg.created_at
        };
      }
    }

    res.status(200).json({ success: true, data: conversationsMap });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/chat/notifications
 * Fetch unread notification counts grouped by partner
 */
router.get('/chat/notifications', protect, async (req, res) => {
  try {
    const myId = req.user.id || req.user._id.toString();
    const ChatNotificationDb = getChatNotificationDb();
    const allNotifs = await ChatNotificationDb.find({ user_id: myId });
    
    const countsMap = {};
    for (const notif of allNotifs) {
      countsMap[notif.partner_id] = (countsMap[notif.partner_id] || 0) + 1;
    }

    res.status(200).json({ success: true, data: countsMap });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/expert/chat/notification-details
 * Fetch detailed unread chat notifications for log view
 */
router.get('/chat/notification-details', protect, async (req, res) => {
  try {
    const myId = req.user.id || req.user._id.toString();
    const ChatNotificationDb = getChatNotificationDb();
    const ChatMessageDb = getChatMessageDb();
    const UserDb = getUserDb();
    
    const allNotifs = await ChatNotificationDb.find({ user_id: myId });
    const allMsgs = await ChatMessageDb.find({});
    const allUsers = await UserDb.find({});
    
    const detailedNotifs = [];
    for (const notif of allNotifs) {
      const msg = allMsgs.find(m => m.id === notif.message_id);
      const sender = allUsers.find(u => (u.id || u._id.toString()) === notif.partner_id);
      if (msg && sender) {
        detailedNotifs.push({
          id: notif.id,
          partnerId: notif.partner_id,
          senderName: sender.fullName || sender.username,
          messageText: msg.message,
          createdAt: notif.createdAt
        });
      }
    }
    
    // Sort descending by time
    detailedNotifs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.status(200).json({ success: true, data: detailedNotifs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
