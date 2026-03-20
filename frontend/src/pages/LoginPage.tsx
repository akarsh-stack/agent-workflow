import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Zap, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login, register } = useAuthStore();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isRegister) {
                await register(email, password, fullName || undefined);
            } else {
                await login(email, password);
            }
            navigate('/');
        } catch (err: any) {
            setError(err.response?.data?.detail || 'An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left — Hero Panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-surface relative overflow-hidden flex-col justify-center items-center p-12">
                {/* Animated background */}
                <div className="absolute inset-0 opacity-20">
                    <svg className="w-full h-full" viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg">
                        {/* Neural network nodes */}
                        {[
                            [200, 100], [400, 80], [600, 120], [150, 250], [350, 200],
                            [550, 230], [100, 400], [300, 350], [500, 380], [700, 350],
                            [200, 500], [400, 480], [600, 500],
                        ].map(([cx, cy], i) => (
                            <g key={i}>
                                <circle cx={cx} cy={cy} r="6" fill="#3B82F6" className="neural-node" style={{ animationDelay: `${i * 0.2}s` }} />
                                <circle cx={cx} cy={cy} r="12" fill="none" stroke="#3B82F6" strokeWidth="1" opacity="0.3" className="neural-node" style={{ animationDelay: `${i * 0.2}s` }} />
                            </g>
                        ))}
                        {/* Connection lines */}
                        {[
                            [200, 100, 400, 80], [400, 80, 600, 120], [200, 100, 350, 200], [400, 80, 350, 200],
                            [600, 120, 550, 230], [150, 250, 350, 200], [350, 200, 550, 230], [150, 250, 300, 350],
                            [350, 200, 300, 350], [550, 230, 500, 380], [100, 400, 300, 350], [300, 350, 500, 380],
                            [500, 380, 700, 350], [100, 400, 200, 500], [300, 350, 400, 480], [500, 380, 600, 500],
                        ].map(([x1, y1, x2, y2], i) => (
                            <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2}
                                stroke="#3B82F6" strokeWidth="1" opacity="0.2"
                                className="neural-line" style={{ animationDelay: `${i * 0.15}s` }}
                            />
                        ))}
                    </svg>
                </div>

                {/* Content */}
                <div className="relative z-10 text-center max-w-md">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-8 shadow-lg shadow-primary/30">
                        <Zap className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold text-text-primary mb-4">
                        AgentFlow
                    </h1>
                    <p className="text-lg text-text-secondary leading-relaxed">
                        Build, orchestrate, and monitor autonomous multi-agent workflows.
                        Automate complex business processes with AI-powered agents.
                    </p>
                    <div className="mt-10 grid grid-cols-3 gap-6">
                        {[
                            { label: 'Agents', value: '5+' },
                            { label: 'Tools', value: '9+' },
                            { label: 'Real-time', value: 'Live' },
                        ].map((stat) => (
                            <div key={stat.label} className="text-center">
                                <div className="text-2xl font-bold text-primary">{stat.value}</div>
                                <div className="text-xs text-text-muted mt-1">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right — Login Form */}
            <div className="flex-1 flex items-center justify-center p-8 bg-background">
                <div className="w-full max-w-md">
                    {/* Mobile logo */}
                    <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                            <Zap className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-2xl font-bold text-text-primary">AgentFlow</span>
                    </div>

                    <h2 className="text-2xl font-bold text-text-primary mb-2">
                        {isRegister ? 'Create account' : 'Welcome back'}
                    </h2>
                    <p className="text-text-secondary mb-8">
                        {isRegister
                            ? 'Get started with your AI workflow automation.'
                            : 'Sign in to your AgentFlow workspace.'}
                    </p>

                    {error && (
                        <div className="mb-4 p-3 rounded-card bg-error-light border border-error/30 text-error text-sm animate-fade-in">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {isRegister && (
                            <div className="animate-slide-up">
                                <label className="block text-sm font-medium text-text-secondary mb-1.5">Full Name</label>
                                <input
                                    id="register-name"
                                    type="text"
                                    className="input"
                                    placeholder="John Doe"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
                            <input
                                id="login-email"
                                type="email"
                                className="input"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
                            <div className="relative">
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    className="input pr-10"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={8}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            id="login-submit"
                            type="submit"
                            disabled={loading}
                            className="btn-primary w-full h-11 text-base mt-2"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                isRegister ? 'Create Account' : 'Sign In'
                            )}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <button
                            onClick={() => { setIsRegister(!isRegister); setError(''); }}
                            className="text-sm text-primary hover:text-primary-hover transition-colors"
                            id="toggle-auth-mode"
                        >
                            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Create one"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
