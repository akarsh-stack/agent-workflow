import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 responses — attempt token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const refreshToken = localStorage.getItem('refresh_token');
                if (refreshToken) {
                    const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
                        refresh_token: refreshToken,
                    });
                    localStorage.setItem('access_token', data.access_token);
                    localStorage.setItem('refresh_token', data.refresh_token);
                    originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
                    return api(originalRequest);
                }
            } catch {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

// ─── Auth API ─────────────────────────────────────────────────────
export const authApi = {
    register: (email: string, password: string, full_name?: string) =>
        api.post('/auth/register', { email, password, full_name }),
    login: (email: string, password: string) =>
        api.post('/auth/login', { email, password }),
    getMe: () => api.get('/auth/me'),
    refresh: (refresh_token: string) =>
        api.post('/auth/refresh', { refresh_token }),
    logout: () => api.post('/auth/logout'),
};

// ─── Workflows API ────────────────────────────────────────────────
export const workflowsApi = {
    list: (skip = 0, limit = 20, search?: string) =>
        api.get('/workflows', { params: { skip, limit, search } }),
    get: (id: string) => api.get(`/workflows/${id}`),
    create: (data: { name: string; description?: string; graph_json?: object }) =>
        api.post('/workflows', data),
    update: (id: string, data: { name?: string; description?: string; graph_json?: object }) =>
        api.put(`/workflows/${id}`, data),
    delete: (id: string) => api.delete(`/workflows/${id}`),
    templates: () => api.get('/workflows/templates'),
};

// ─── Executions API ───────────────────────────────────────────────
export const executionsApi = {
    create: (workflow_id: string) => api.post('/executions', { workflow_id }),
    list: (params?: { skip?: number; limit?: number; workflow_id?: string; status_filter?: string }) =>
        api.get('/executions', { params }),
    get: (id: string) => api.get(`/executions/${id}`),
    cancel: (id: string) => api.post(`/executions/${id}/cancel`),
    dashboard: () => api.get('/executions/dashboard'),
};

// ─── Agents API ───────────────────────────────────────────────────
export const agentsApi = {
    list: () => api.get('/agents'),
    get: (name: string) => api.get(`/agents/${name}`),
    tools: () => api.get('/agents/tools/list'),
};

export default api;
