import axios from 'axios';

// Use relative base URL so the FE works behind Nginx (dev can proxy or set VITE_API_BASE_URL)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = {
  // Session & Chat
  createSession: async () => {
    const response = await axios.post(`${API_BASE_URL}/sessions`);
    return response.data;
  },

  getSessions: async () => {
    const response = await axios.get(`${API_BASE_URL}/sessions`);
    return response.data;
  },

  deleteSession: async (sessionId) => {
    const response = await axios.delete(`${API_BASE_URL}/sessions/${sessionId}`);
    return response.data;
  },

  getSessionHistory: async (sessionId) => {
    const response = await axios.get(`${API_BASE_URL}/sessions/${sessionId}/history`);
    return response.data;
  },

  sendMessage: async (sessionId, message) => {
    const response = await axios.post(`${API_BASE_URL}/chat`, {
      session_id: sessionId,
      message: message
    });
    return response.data;
  },

  // Wikipedia
  getArticles: async (skip = 0, limit = 12) => {
    const response = await axios.get(`${API_BASE_URL}/wiki/articles`, { params: { skip, limit } });
    return response.data;
  },

  getArticleDetail: async (slug) => {
    const response = await axios.get(`${API_BASE_URL}/wiki/articles/${slug}`);
    return response.data;
  },

  getCategories: async () => {
    const response = await axios.get(`${API_BASE_URL}/wiki/categories`);
    return response.data;
  },

  searchWiki: async (query, skip = 0, limit = 10) => {
    const response = await axios.get(`${API_BASE_URL}/wiki/search`, { params: { q: query, skip, limit } });
    return response.data;
  },

  semanticSearch: async (query, limit = 10) => {
    const response = await axios.get(`${API_BASE_URL}/wiki/semantic-search`, { params: { q: query, limit } });
    return response.data;
  },

  getRelatedArticles: async (slug) => {
    const response = await axios.get(`${API_BASE_URL}/wiki/articles/${slug}/related`);
    return response.data;
  },

  // Settings
  getSettings: async () => {
    const response = await axios.get(`${API_BASE_URL}/settings`);
    return response.data;
  },

  updateSettings: async (settings) => {
    const response = await axios.post(`${API_BASE_URL}/settings`, settings);
    return response.data;
  }
};

export default api;
