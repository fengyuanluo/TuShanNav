import React, { useState } from 'react';
import { ShieldCheck, X, LogIn } from 'lucide-react';
import { t } from '../services/i18n';
import { Language } from '../types';
import { ApiService, isApiError } from '../services/api';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (token: string, username: string) => void;
  lang: Language;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess, lang }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(t('login.error', lang));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await ApiService.login(username.trim(), password);
      onLoginSuccess(response.token, username.trim());
      setPassword('');
      setUsername('');
      onClose();
    } catch (err) {
      if (isApiError(err)) {
        setError(err.message || t('login.error', lang));
      } else {
        setError(t('login.error', lang));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border w-full max-w-sm rounded-2xl shadow-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-text-main flex items-center gap-2">
            <ShieldCheck className="text-primary" />
            {t('login.title', lang)}
          </h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-main">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">
              {t('login.username', lang)}
            </label>
            <input
              type="text"
              className={`w-full bg-background border ${error ? 'border-red-500' : 'border-border'} rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary`}
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">
              {t('login.pwd', lang)}
            </label>
            <input
              type="password"
              className={`w-full bg-background border ${error ? 'border-red-500' : 'border-border'} rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary`}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:opacity-90 text-white py-2 rounded-lg font-medium transition-all shadow-lg shadow-primary/20 flex justify-center items-center gap-2"
          >
            <LogIn size={18} />
            {t('login.submit', lang)}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
