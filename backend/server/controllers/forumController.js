import { getForumPostDb } from '../models/ForumPost.js';
import { getForumReplyDb } from '../models/ForumReply.js';

export const getForumPosts = async (req, res) => {
  try {
    const ForumPostDb = getForumPostDb();
    const ForumReplyDb = getForumReplyDb();

    const posts = await ForumPostDb.find({});
    
    // Enrich posts with replies
    const enriched = [];
    for (const post of posts) {
      const replies = await ForumReplyDb.find({ post_id: String(post.id) });
      
      // Sort replies by upvotes descending
      replies.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
      
      // Parse database numbers to booleans
      const formattedReplies = replies.map(r => ({
        ...r,
        isExpert: Boolean(r.isExpert)
      }));

      enriched.push({
        ...post,
        replies: formattedReplies
      });
    }

    // Sort posts by date descending
    enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    console.error('getForumPosts error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createForumPost = async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Please provide title and content.' });
    }

    const ForumPostDb = getForumPostDb();
    const authorName = req.user.name || 'Anonymous';
    
    const postId = 'post_' + Math.random().toString(36).substring(2, 9);
    const newPost = await ForumPostDb.create({
      id: postId,
      author_id: req.user.id,
      authorName,
      title,
      content,
      upvotes: 0,
      createdAt: new Date().toISOString()
    });

    res.status(201).json({ success: true, data: { ...newPost, author_id: req.user.id, replies: [] } });
  } catch (error) {
    console.error('createForumPost error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addForumReply = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Please provide reply content.' });
    }

    const ForumPostDb = getForumPostDb();
    const ForumReplyDb = getForumReplyDb();

    const post = await ForumPostDb.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Forum post not found.' });
    }

    const authorName = req.user.name || 'Anonymous';
    const isExpert = req.user.role === 'expert' ? 1 : 0;
    
    const replyId = 'reply_' + Math.random().toString(36).substring(2, 9);
    const newReply = await ForumReplyDb.create({
      id: replyId,
      post_id: String(postId),
      author_id: req.user.id,
      authorName,
      isExpert,
      content,
      upvotes: 0,
      createdAt: new Date().toISOString()
    });

    res.status(201).json({ success: true, data: { ...newReply, author_id: req.user.id, isExpert: Boolean(isExpert) } });
  } catch (error) {
    console.error('addForumReply error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const upvoteForumReply = async (req, res) => {
  try {
    const { postId, replyId } = req.params;
    const ForumReplyDb = getForumReplyDb();

    const reply = await ForumReplyDb.findById(replyId);
    if (!reply) {
      return res.status(404).json({ success: false, message: 'Reply not found.' });
    }

    const currentUpvotes = Number(reply.upvotes || 0);
    const updated = await ForumReplyDb.findByIdAndUpdate(replyId, {
      upvotes: currentUpvotes + 1
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('upvoteForumReply error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteForumPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const ForumPostDb = getForumPostDb();
    const ForumReplyDb = getForumReplyDb();

    const post = await ForumPostDb.findOne({ id: postId });
    if (!post) {
      return res.status(404).json({ success: false, message: 'Forum post not found.' });
    }

    // Authorization check
    if (post.author_id && post.author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You are not authorized to delete this post.' });
    }

    await ForumPostDb.deleteOne({ id: postId });
    await ForumReplyDb.deleteMany({ post_id: postId });

    res.status(200).json({ success: true, message: 'Post and its replies deleted successfully.' });
  } catch (error) {
    console.error('deleteForumPost error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteForumReply = async (req, res) => {
  try {
    const { replyId } = req.params;
    const ForumReplyDb = getForumReplyDb();

    const reply = await ForumReplyDb.findOne({ id: replyId });
    if (!reply) {
      return res.status(404).json({ success: false, message: 'Reply not found.' });
    }

    // Authorization check
    if (reply.author_id && reply.author_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You are not authorized to delete this reply.' });
    }

    await ForumReplyDb.deleteOne({ id: replyId });

    res.status(200).json({ success: true, message: 'Reply deleted successfully.' });
  } catch (error) {
    console.error('deleteForumReply error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
