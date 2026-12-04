import api from './api'

export const betaService = {
  async getConsentStatus() {
    const response = await api.get('/beta/consent-status')
    return response.data
  },

  async acceptConsent() {
    const response = await api.post('/beta/consent', { accepted: true })
    return response.data
  },

  async submitFeedback(payload) {
    const response = await api.post('/beta/feedback', payload)
    return response.data
  },

  async deleteMyData() {
    const response = await api.delete('/beta/my-data')
    return response.data
  },
}
