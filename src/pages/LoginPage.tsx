import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';

export const LoginPage: React.FC = () => {
  const { setUser, showToast } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [obscure, setObscure] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast('Enter email and password', 'error');
      return;
    }
    setLoading(true);
    try {
      const loggedIn = await authService.signIn(email.trim(), password.trim());
      setUser(loggedIn);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0D47A1] via-[#1565C0] to-[#1976D2] p-6">
      <div className="w-full max-w-md flex flex-col items-center">
        <div className="w-22 h-22 rounded-full overflow-hidden shadow-2xl bg-white ring-4 ring-white/20 mb-5">
          <img
            src={env.branding.logoPath}
            alt={env.branding.companyName}
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-white text-2xl font-bold tracking-widest">
          {env.branding.companyName}
        </h1>
        <p className="text-white/75 text-sm tracking-wide mt-1 mb-9">
          {env.branding.portalSubtitle}
        </p>

        <div className="w-full bg-white rounded-3xl shadow-2xl p-7">
          <h2 className="text-[22px] font-bold text-[#0D47A1]">Sign In</h2>
          <p className="text-slate-400 text-xs mt-1 mb-6">Welcome back! Please login.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/20 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={obscure ? 'password' : 'text'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/20 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setObscure((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {obscure ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 py-3.5 rounded-xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-base tracking-wide shadow-md transition disabled:opacity-60 flex items-center justify-center"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                'Login'
              )}
            </button>
          </form>
        </div>

        <Link
          to="/register"
          className="mt-5 text-white/80 hover:text-white text-sm font-medium transition"
        >
          New associate ? Register here
        </Link>
      </div>
    </div>
  );
};
