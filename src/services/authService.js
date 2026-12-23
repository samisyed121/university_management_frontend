import api from './api'

export const authService = {
  /**
   * Backend uses OAuth2PasswordRequestForm:
   * must be sent as application/x-www-form-urlencoded with username & password.
   */
  async login(username, password) {
    const formData = new URLSearchParams()
    formData.append('username', username)
    formData.append('password', password)

    const { data } = await api.post('/users/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
    return data
  },

  async register({ username, email, password }) {
    const { data } = await api.post('/users/register', {
      username,
      email,
      password,
    })
    return data
  },

  async getMe() {
    const { data } = await api.get('/users/me')
    return data
  },
}
