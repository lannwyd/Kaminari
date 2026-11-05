import axios from 'axios'
import { useAuth } from '../store/useAuth'

export const API_URL = 'http://localhost:3000'

export const api = axios.create({
    baseURL: `${API_URL}/api`
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url ?? ''
        const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register')

        if (error.response?.status === 401 && !isAuthRoute) {
            useAuth.getState().logout()
        }

        return Promise.reject(error)
    }
)