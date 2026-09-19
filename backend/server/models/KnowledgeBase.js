import { MySQLCollection } from '../config/db.js';

export const KnowledgeBaseDb = new MySQLCollection('knowledgebase');

export const getKnowledgeBaseDb = () => {
  return KnowledgeBaseDb;
};
