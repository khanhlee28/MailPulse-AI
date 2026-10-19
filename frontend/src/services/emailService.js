import { api } from './api'

export const emailService = {
  /**
   * Fetch emails with filters, search, and pagination.
   */
  async getEmails(params = {}) {
    const cleanParams = {}
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        cleanParams[key] = params[key]
      }
    })
    const response = await api.get('/emails', { params: cleanParams })
    return response.data
  },

  /**
   * Fetch detailed email message by ID.
   */
  async getEmailDetail(messageId) {
    const response = await api.get(`/emails/${messageId}`)
    return response.data
  },

  /**
   * Fetch thread messages in chronological order.
   */
  async getThreadDetail(threadId) {
    const response = await api.get(`/threads/${threadId}`)
    return response.data
  },
}
