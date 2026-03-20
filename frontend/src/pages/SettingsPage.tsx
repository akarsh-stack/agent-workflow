import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { Key, User, Bell, Shield, Save, Eye, EyeOff } from 'lucide-react';

export default function SettingsPage() {
    const { user } = useAuthStore();
    const [activeTab, setActiveTab] = useState('profile');
    const [saved, setSaved] = useState(false);

    // API Keys state
    const [apiKeys, setApiKeys] = useState({
        openai: '',
        tavily: '',
        serpapi: '',
        news: '',
        weather: '',
    });
    const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'api-keys', label: 'API Keys', icon: Key },
        { id: 'notifications', label: 'Notifications', icon: Bell },
    ];

    return (
        <div className="space-y-6 animate-fade-in max-w-4xl">
            <div>
                <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
                <p className="text-text-secondary text-sm mt-1">Manage your account and integrations.</p>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-surface rounded-lg w-fit">
                {tabs.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === id
                                ? 'bg-primary text-white shadow-sm'
                                : 'text-text-secondary hover:text-text-primary'
                            }`}
                    >
                        <Icon className="w-4 h-4" />
                        {label}
                    </button>
                ))}
            </div>

            {/* Profile Tab */}
            {activeTab === 'profile' && (
                <div className="card animate-fade-in">
                    <h3 className="text-lg font-semibold text-text-primary mb-6">Profile Settings</h3>
                    <div className="space-y-4 max-w-md">
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1">Email</label>
                            <input className="input" value={user?.email || ''} disabled />
                            <p className="text-xs text-text-muted mt-1">Email cannot be changed.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1">Full Name</label>
                            <input className="input" defaultValue={user?.full_name || ''} placeholder="Your name" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1">Role</label>
                            <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4 text-primary" />
                                <span className="text-sm text-text-primary capitalize">{user?.role || 'user'}</span>
                            </div>
                        </div>
                        <button onClick={handleSave} className="btn-primary mt-4">
                            <Save className="w-4 h-4" /> Save Changes
                        </button>
                    </div>
                </div>
            )}

            {/* API Keys Tab */}
            {activeTab === 'api-keys' && (
                <div className="card animate-fade-in">
                    <h3 className="text-lg font-semibold text-text-primary mb-2">API Keys</h3>
                    <p className="text-sm text-text-muted mb-6">
                        Configure API keys for external services used by agents.
                    </p>
                    <div className="space-y-4 max-w-lg">
                        {[
                            { key: 'openai', label: 'OpenAI API Key', placeholder: 'sk-...' },
                            { key: 'tavily', label: 'Tavily API Key', placeholder: 'tvly-...' },
                            { key: 'serpapi', label: 'SerpAPI Key', placeholder: 'Your SerpAPI key' },
                            { key: 'news', label: 'News API Key', placeholder: 'Your NewsAPI key' },
                            { key: 'weather', label: 'Weather API Key', placeholder: 'Your OpenWeatherMap key' },
                        ].map(({ key, label, placeholder }) => (
                            <div key={key}>
                                <label className="block text-sm font-medium text-text-secondary mb-1">{label}</label>
                                <div className="relative">
                                    <input
                                        type={showKeys[key] ? 'text' : 'password'}
                                        className="input pr-10 font-mono text-xs"
                                        placeholder={placeholder}
                                        value={apiKeys[key as keyof typeof apiKeys]}
                                        onChange={(e) => setApiKeys(prev => ({ ...prev, [key]: e.target.value }))}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowKeys(prev => ({ ...prev, [key]: !prev[key] }))}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary"
                                    >
                                        {showKeys[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        ))}
                        <button onClick={handleSave} className="btn-primary mt-4">
                            <Save className="w-4 h-4" /> Save API Keys
                        </button>
                    </div>
                </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
                <div className="card animate-fade-in">
                    <h3 className="text-lg font-semibold text-text-primary mb-2">Notification Preferences</h3>
                    <p className="text-sm text-text-muted mb-6">Control what notifications you receive.</p>
                    <div className="space-y-4 max-w-md">
                        {[
                            { label: 'Workflow completed', desc: 'Get notified when a workflow execution finishes.' },
                            { label: 'Workflow failed', desc: 'Get alerted when a workflow execution fails.' },
                            { label: 'System updates', desc: 'Receive notifications about platform updates.' },
                            { label: 'Weekly summary', desc: 'Receive a weekly report of your workflow activity.' },
                        ].map(({ label, desc }, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-surface-light rounded-card">
                                <div>
                                    <p className="text-sm font-medium text-text-primary">{label}</p>
                                    <p className="text-xs text-text-muted mt-0.5">{desc}</p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" defaultChecked={i < 2} className="sr-only peer" />
                                    <div className="w-9 h-5 bg-surface-hover rounded-full peer peer-checked:bg-primary
                    after:content-[''] after:absolute after:top-[2px] after:left-[2px]
                    after:bg-white after:rounded-full after:h-4 after:w-4
                    after:transition-all peer-checked:after:translate-x-full" />
                                </label>
                            </div>
                        ))}
                        <button onClick={handleSave} className="btn-primary mt-4">
                            <Save className="w-4 h-4" /> Save Preferences
                        </button>
                    </div>
                </div>
            )}

            {/* Save Toast */}
            {saved && (
                <div className="toast-success animate-slide-in">
                    ✅ Settings saved successfully!
                </div>
            )}
        </div>
    );
}
