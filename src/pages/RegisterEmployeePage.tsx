import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User, Users } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';

const GROUP_OPTIONS = env.employeeGroups;

export const RegisterEmployeePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [groupName, setGroupName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [obscurePass, setObscurePass] = useState(true);
  const [obscureConfirm, setObscureConfirm] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return showToast('Enter name', 'error');
    if (!email.includes('@')) return showToast('Enter valid email', 'error');
    if (GROUP_OPTIONS.length > 0 && !groupName) return showToast('Please select a group', 'error');
    if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');
    if (password !== confirmPassword) return showToast('Passwords do not match', 'error');

    setLoading(true);
    try {
      await authService.registerEmployee({
        email: email.trim(),
        name: name.trim(),
        groupName,
        password: password.trim(),
      });
      showToast('Registration successful! Please login.', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0D47A1] via-[#1565C0] to-[#1976D2] p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-white text-xl font-bold">Associate Registration</h1>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-7">
          <h2 className="text-[22px] font-bold text-[#0D47A1]">Create Account</h2>
          <p className="text-slate-400 text-xs mt-1 mb-6">Fill in your details to register.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Group Name {GROUP_OPTIONS.length === 0 ? '(Optional)' : ''}
              </label>
              <div className="relative">
                <Users className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                {GROUP_OPTIONS.length > 0 ? (
                  <select
                    required
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                  >
                    <option value="">Select Group</option>
                    {GROUP_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Enter group name"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={obscurePass ? 'password' : 'text'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setObscurePass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {obscurePass ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-[#1565C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={obscureConfirm ? 'password' : 'text'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#F5F9FF] border border-slate-200 focus:border-[#1565C0] outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setObscureConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {obscureConfirm ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 rounded-xl bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold text-base shadow-md transition disabled:opacity-60 flex items-center justify-center"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                'Register'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
