import api from './api'

export const enrollmentService = {
  async enroll(studentId, courseId) {
    const { data } = await api.post('/enrollments/', {
      student_id: Number(studentId),
      course_id: Number(courseId),
    })
    return data
  },

  async getByStudent(studentId) {
    const { data } = await api.get(`/enrollments/student/${studentId}`)
    return data
  },

  async getByCourse(courseId) {
    const { data } = await api.get(`/enrollments/course/${courseId}`)
    return data
  },

  async unenroll(studentId, courseId) {
    const { data } = await api.delete(
      `/enrollments/student/${studentId}/course/${courseId}`
    )
    return data
  },
}
