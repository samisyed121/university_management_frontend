import api from './api'

export const userService = {
  async getAll() {
    const { data } = await api.get('/users/')
    return data
  },

  async getById(id) {
    const { data } = await api.get(`/users/${id}`)
    return data
  },

  /**
   * Backend user creation goes through POST /users/register
   * which accepts { username, email, password } and defaults role to "student".
   */
  async create(payload) {
    const { data } = await api.post('/users/register', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await api.delete(`/users/${id}`)
    return data
  },
}
