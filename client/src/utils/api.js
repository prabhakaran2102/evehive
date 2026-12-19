import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
    baseURL: 'http://localhost:5051/api',
});

// Request Interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error.response?.data?.message || 'Something went wrong';

        if (error.response?.status === 401) {
            // Unauthorized - clear storage and redirect
            localStorage.clear();
            if (!window.location.pathname.includes('/login')) {
                window.location.href = '/login';
                toast.error('Session expired. Please login again.');
            }
        } else if (error.response?.status === 429) {
            toast.error('Too many requests. Please slow down.');
        } else if (error.code === 'ERR_NETWORK') {
            toast.error('Unable to connect to server. Check your connection.');
        } else {
            // Generic error toast (optional, can be overridden in components)
            // toast.error(message);
        }

        return Promise.reject(error);
    }
);

export default api;
