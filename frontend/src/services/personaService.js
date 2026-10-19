import api from './api';

export const personaService = {
  listPersonas: async () => {
    const res = await api.get('/personas');
    return res.data;
  },

  createPersona: async (data) => {
    const res = await api.post('/personas', data);
    return res.data;
  },

  updatePersona: async (id, data) => {
    const res = await api.put(`/personas/${id}`, data);
    return res.data;
  },

  deletePersona: async (id) => {
    const res = await api.delete(`/personas/${id}`);
    return res.data;
  },

  setDefaultPersona: async (id) => {
    const res = await api.patch(`/personas/${id}/default`);
    return res.data;
  },
};

export default personaService;
