import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ShieldCheck, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../api/client';

interface LoginForm {
  identifier: string;
  password: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (values: LoginForm) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await login(values.identifier, values.password);
      notify('success', 'Signed in', 'Welcome back to SecureFileWiper.');
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-sky-600/10 blur-3xl" />

      <div className="w-full max-w-md card-panel border-cyber-border bg-cyber-surface/95 p-8 relative z-10">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-500/25 mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SecureFileWiper</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            AI-Assisted Secure Data Management & Encryption
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="identifier" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Email or Username
            </label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              className="input-field"
              placeholder="analyst@example.com"
              {...register('identifier', { required: 'Email or username is required' })}
            />
            {errors.identifier && (
              <p className="mt-1 text-xs text-rose-400">{errors.identifier.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input-field"
              placeholder="••••••••"
              {...register('password', { required: 'Password is required' })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 mt-2">
            <Lock className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-cyan-400 hover:text-cyan-300">
            Create account
          </Link>
        </p>

        <div className="mt-6 rounded-lg border border-cyber-border bg-cyber-bg/70 p-3 text-[11px] text-slate-400 leading-relaxed">
          <strong className="text-slate-300">Zero-Knowledge Design:</strong> File encryption keys are generated
          in your browser via the Web Crypto API and are never sent to the server.
        </div>
      </div>
    </div>
  );
}
