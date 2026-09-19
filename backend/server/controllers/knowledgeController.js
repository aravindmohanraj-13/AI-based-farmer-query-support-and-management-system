import { getKnowledgeBaseDb } from '../models/KnowledgeBase.js';

export const getArticles = async (req, res) => {
  try {
    const KBDb = getKnowledgeBaseDb();
    const articles = await KBDb.find({});
    res.status(200).json({ success: true, count: articles.length, data: articles });
  } catch (error) {
    console.error('Get articles error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addArticle = async (req, res) => {
  try {
    const { crop, problem, solution, prevention, district, season, category, images, references } = req.body;
    const KBDb = getKnowledgeBaseDb();

    const newArticle = await KBDb.create({
      crop,
      problem,
      solution,
      prevention: prevention || '',
      district: district || '',
      season: season || '',
      category: category || 'Crop Disease',
      images: images || [],
      references: references || []
    });

    res.status(201).json({ success: true, data: newArticle, message: 'KB Article added successfully.' });
  } catch (error) {
    console.error('Add article error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteArticle = async (req, res) => {
  try {
    const KBDb = getKnowledgeBaseDb();
    const article = await KBDb.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }

    await KBDb.deleteMany({ id: req.params.id }); // deleteMany works for local fallback and standard operations

    res.status(200).json({ success: true, message: 'Article deleted successfully.' });
  } catch (error) {
    console.error('Delete article error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
