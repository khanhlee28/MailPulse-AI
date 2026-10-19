import api from './api';

export const draftService = {
  createDraft: async (data) => {
    const res = await api.post('/drafts', data);
    return res.data;
  },

  listDrafts: async (params = {}) => {
    const res = await api.get('/drafts', { params });
    return res.data;
  },

  getDraft: async (id) => {
    const res = await api.get(`/drafts/${id}`);
    return res.data;
  },

  updateDraft: async (id, data) => {
    const res = await api.put(`/drafts/${id}`, data);
    return res.data;
  },

  deleteDraft: async (id) => {
    const res = await api.delete(`/drafts/${id}`);
    return res.data;
  },

  saveToGmail: async (id) => {
    const res = await api.post(`/drafts/${id}/save-to-gmail`);
    return res.data;
  },

  sendDraft: async (id, confirmSend = true) => {
    const res = await api.post(`/drafts/${id}/send`, { confirm_send: confirmSend });
    return res.data;
  },

  getSmartReply: async (messageId, data = {}) => {
    const res = await api.post(`/emails/${messageId}/smart-reply`, data);
    return res.data;
  },

  generateAiCompose: async (data = {}) => {
    const res = await api.post('/emails/ai-compose', data);
    return res.data;
  },

  prepareReply: async (messageId, data = {}) => {
    const res = await api.post(`/emails/${messageId}/reply`, data);
    return res.data;
  },

  prepareReplyAll: async (messageId, data = {}) => {
    const res = await api.post(`/emails/${messageId}/reply-all`, data);
    return res.data;
  },

  prepareForward: async (messageId, data = {}) => {
    const res = await api.post(`/emails/${messageId}/forward`, data);
    return res.data;
  },
};

export default draftService;
