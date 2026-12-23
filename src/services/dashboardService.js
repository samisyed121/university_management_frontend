import api from './api'

export const dashboardService = {
  async getStatistics() {
    const { data } = await api.get('/dashboard/statistics')
    return data
  },
}
