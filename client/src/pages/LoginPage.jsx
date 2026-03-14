import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plane, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { setAuth } from '../store/authSlice';
import authService from '../services/authService';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const data = await authService.login(email, password);
      dispatch(setAuth(data));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-6 selection:bg-accent/20 selection:text-primary">
      <div className="bg-white border border-divider rounded-[4px] p-12 w-full max-w-[460px] animate-in fade-in duration-700">
        {/* LOGO SECTION */}
        <div className="flex flex-col items-center mb-12">
          <div className="flex items-center gap-4 mb-4 grayscale">
            <div className="w-12 h-12 flex items-center justify-center bg-neutral-100 border border-divider rounded-sm text-primary">
              <Plane size={24} strokeWidth={2.5} />
            </div>
            <span className="font-extrabold text-4xl text-primary tracking-tighter">TrippyGo</span>
          </div>
          <p className="text-neutral-400 text-center font-bold text-[11px] uppercase tracking-[0.3em]">Effortless AI Intelligence</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-8">
          <div className="space-y-3">
            <label className="label-small ml-1">Account ID</label>
            <input 
              type="email" 
              required
              placeholder="vogue@lifestyle.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-minimal"
            />
          </div>

          <div className="space-y-3">
            <label className="label-small ml-1">Access Key</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"}
                required
                placeholder="············"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-minimal pr-12"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-300 hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="border-l-2 border-primary bg-neutral-50 text-neutral-800 text-[12px] p-4 font-medium flex items-center gap-3 animate-in slide-in-from-left-2 duration-300">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="btn-minimal w-full py-4 text-[13px] uppercase tracking-widest mt-4"
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Authenticate'}
          </button>
        </form>

        <div className="mt-12 text-center text-[12px] text-neutral-400 font-bold uppercase tracking-widest">
            <Link to="/register" className="text-neutral-400 hover:text-primary transition-all border-b border-divider pb-1">
              Create Entry Request
            </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
