import axios from 'axios';

const api = axios.create({
    baseURL: 'https://nginx.kakka.work/api',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

export default api;
