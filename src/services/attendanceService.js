import api from './api'

export const attendanceService = {
  async mark(payload) {
    const { data } = await api.post('/attendance/', payload)
    return data
  },

  async getByStudent(studentId) {
    const { data } = await api.get(`/attendance/student/${studentId}`)
    return data
  },

  async getByCourse(courseId) {
    const { data } = await api.get(`/attendance/course/${courseId}`)
    return data
  },

  async getStudentReport(studentId) {
    const { data } = await api.get(`/attendance/student/${studentId}/report`)
    return data
  },

  async update(attendanceId, payload) {
    const { data } = await api.put(`/attendance/${attendanceId}`, payload)
    return data
  },

  async remove(attendanceId) {
    const { data } = await api.delete(`/attendance/${attendanceId}`)
    return data
  },
}
