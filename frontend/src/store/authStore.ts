import { create } from 'zustand';
import { authApi } from '@/api/client';

interface User {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    is_active: boolean;
    created_at: string;
}

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string, fullName?: string) => Promise<void>;
    logout: () => void;
    fetchUser: () => Promise<void>;
    setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: !!localStorage.getItem('access_token'),
    isLoading: false,

    login: async (email, password) => {
        const { data } = await authApi.login(email, password);
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);

        const { data: user } = await authApi.getMe();
        set({ user, isAuthenticated: true });
    },

    register: async (email, password, fullName) => {
        await authApi.register(email, password, fullName);
        // Auto-login after register
        const { data } = await authApi.login(email, password);
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);

        const { data: user } = await authApi.getMe();
        set({ user, isAuthenticated: true });
    },

    logout: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        set({ user: null, isAuthenticated: false });
    },

    fetchUser: async () => {
        try {
            const { data } = await authApi.getMe();
            set({ user: data, isAuthenticated: true });
        } catch {
            set({ user: null, isAuthenticated: false });
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
        }
    },

    setLoading: (loading) => set({ isLoading: loading }),
}));
