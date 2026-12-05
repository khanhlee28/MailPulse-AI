import api from './api'

export const betaService = {
  async getPublicDisclosure() {
    const response = await api.get('/beta/public-disclosure')
    return response.data
  },

  async getConsentStatus() {
    const response = await api.get('/beta/consent-status')
    return response.data
  },

  async acceptConsent() {
    const response = await api.post('/beta/consent', { accepted: true })
    return response.data
  },

  async setAiProcessingConsent(enabled, policyVersion = 'v1.0') {
    const response = await api.put('/beta/ai-processing-consent', {
      enabled,
      policy_version: policyVersion,
    })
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
