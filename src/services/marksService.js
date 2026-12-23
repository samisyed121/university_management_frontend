import api from './api'

export const marksService = {
  async create(payload) {
    const { data } = await api.post('/marks/', payload)
    return data
  },

  async getByStudent(studentId) {
    const { data } = await api.get(`/marks/student/${studentId}`)
    return data
  },

  async getByCourse(courseId) {
    const { data } = await api.get(`/marks/course/${courseId}`)
    return data
  },

  async update(marksId, payload) {
    const { data } = await api.put(`/marks/${marksId}`, payload)
    return data
  },

  async remove(marksId) {
    const { data } = await api.delete(`/marks/${marksId}`)
    return data
  },
}
