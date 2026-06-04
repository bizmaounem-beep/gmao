import React, { useState } from 'react';
import { translations, Language } from '../utils/translations';
import { KeyRound, ShieldAlert, Cpu, Hammer, Warehouse, HardHat, FileCheck } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (token: string, user: any) => void;
  lang: Language;
  setLang: (lang: Language) => void;
}

export default function AuthScreen({ onLoginSuccess, lang, setLang }: AuthScreenProps) {
  const t = translations[lang];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failure');
      }
      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Error reaching local server');
    } finally {
      setLoading(false);
    }
  };

  // Pre-configured switch credentials helper for direct review
  const handleQuickLogin = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans text-slate-100">
      
      {/* Network Header Signifier */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center text-xs text-slate-400 font-mono">
        <div className="flex items-center gap-2 select-none pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>COMPANY INTRANET SERVER</span>
        </div>
        <div className="flex gap-2 bg-slate-900 border border-slate-800 p-0.5 rounded shadow">
          <button type="button" onClick={() => setLang('fr')} className={`px-2 py-0.5 rounded font-bold text-[9.5px] cursor-pointer ${lang === 'fr' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>FR</button>
          <button type="button" onClick={() => setLang('en')} className={`px-2 py-0.5 rounded font-bold text-[9.5px] cursor-pointer ${lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>EN</button>
          <button type="button" onClick={() => setLang('ar')} className={`px-2 py-0.5 rounded font-bold text-[9.5px] cursor-pointer ${lang === 'ar' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>AR</button>
        </div>
      </div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-8 relative overflow-hidden">
        
        {/* Background steel glow */}
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-slate-800 rounded-full filter blur-3xl opacity-20"></div>
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-blue-900 rounded-full filter blur-3xl opacity-10"></div>

        {/* LOGO */}
        <div className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-700 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Cpu className="w-9 h-9 text-blue-400" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
            GMAO CMMS
          </h1>
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">
            {t.title}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 bg-red-950 border border-red-800 rounded-lg flex items-start gap-2 text-sm text-red-200">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleLoginSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
              Username / Nom d'utilisateur
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-white rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono"
              placeholder="e.g. admin, tech, store"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
              Password / Mot de passe
            </label>
            <input
              type="password"
              required
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-white rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium p-3 rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Log In Securely</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* QUICK ROLE SWITCHER PANEL */}
      <div className="w-full max-w-4xl mt-8">
        <h3 className="text-center text-xs uppercase tracking-widest font-mono text-slate-400 mb-4">
          QUICK SIMULATION DIRECTORIES (Single-Click Account Sign-In)
        </h3>
        
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" id="quick-logins">
          
          <button 
            onClick={() => handleQuickLogin('admin', 'admin123')}
            className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800/80 rounded-lg p-3 transition-all text-left group"
          >
            <div className="flex items-center gap-2 text-rose-400 mb-1">
              <Cpu className="w-4 h-4 shrink-0" />
              <span className="font-semibold text-xs uppercase tracking-wider">Admin</span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">ID: admin</div>
            <div className="text-[10px] text-slate-500 font-mono">PW: admin123</div>
          </button>

          <button 
            onClick={() => handleQuickLogin('manager', 'manager123')}
            className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800/80 rounded-lg p-3 transition-all text-left group"
          >
            <div className="flex items-center gap-2 text-sky-400 mb-1">
              <HardHat className="w-4 h-4 shrink-0" />
              <span className="font-semibold text-xs uppercase tracking-wider">Manager</span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">ID: manager</div>
            <div className="text-[10px] text-slate-500 font-mono">PW: manager123</div>
          </button>

          <button 
            onClick={() => handleQuickLogin('supervisor', 'supervisor123')}
            className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800/80 rounded-lg p-3 transition-all text-left group"
          >
            <div className="flex items-center gap-2 text-violet-400 mb-1">
              <FileCheck className="w-4 h-4 shrink-0" />
              <span className="font-semibold text-xs uppercase tracking-wider">Supervisor</span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">ID: supervisor</div>
            <div className="text-[10px] text-slate-500 font-mono">PW: supervisor123</div>
          </button>

          <button 
            onClick={() => handleQuickLogin('tech', 'tech123')}
            className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800/80 rounded-lg p-3 transition-all text-left group"
          >
            <div className="flex items-center gap-2 text-emerald-400 mb-1">
              <Hammer className="w-4 h-4 shrink-0" />
              <span className="font-semibold text-xs uppercase tracking-wider">Technician</span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">ID: tech</div>
            <div className="text-[10px] text-slate-500 font-mono">PW: tech123</div>
          </button>

          <button 
            onClick={() => handleQuickLogin('store', 'store123')}
            className="bg-slate-900 hover:bg-slate-850 hover:border-slate-700 border border-slate-800/80 rounded-lg p-3 col-span-2 sm:col-span-1 transition-all text-left group"
          >
            <div className="flex items-center gap-2 text-amber-400 mb-1">
              <Warehouse className="w-4 h-4 shrink-0" />
              <span className="font-semibold text-xs uppercase tracking-wider">Storekeeper</span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">ID: store</div>
            <div className="text-[10px] text-slate-500 font-mono">PW: store123</div>
          </button>

        </div>
      </div>
      
    </div>
  );
}
