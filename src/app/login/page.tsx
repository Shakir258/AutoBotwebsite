'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api, ApiError } from '@/lib/api';
import { useToast, ToastProvider } from '@/components/ui/Toast';
import { Bot, Lock, User, AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const { success, error } = useToast();

  const [username, setUsername] = useState('dev');
  const [password, setPassword] = useState('123123123');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await api.login(username, password);
      if (res.success) {
        success('Authentication Successful', 'Session cookie established with native backend.');
        router.push('/dashboard');
      } else {
        setErrorMessage(res.message || 'Invalid credentials.');
      }
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isBackendOffline) {
        setErrorMessage('The PostgreSQL database is offline. Please verify PostgreSQL is active on port 5432.');
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Login failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0f172a] font-sans text-[#f8fafc]">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-500/25">
            <Bot className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-[#60a5fa] to-[#c084fc] bg-clip-text text-transparent">
            AutoBot Platform
          </h1>
          <p className="text-xs text-[#94a3b8]">
            Sign in with your account
          </p>
        </div>

        {/* Card */}
        <Card className="p-6 border-white/10 shadow-2xl space-y-5">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username (e.g. dev)"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-white/10 bg-[#0b1120] text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/25"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-white/10 bg-[#0b1120] text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/25"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full text-sm font-semibold"
              isLoading={isLoading}
            >
              Sign In
            </Button>
          </form>

          {/* Default Credentials Info Box */}
          <div className="p-3 rounded-xl bg-[#0f172a]/70 border border-white/10 text-[11px] text-[#94a3b8] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#f8fafc]">
              <KeyRound className="w-3.5 h-3.5 text-[#3b82f6]" />
              <span>Default AutoBot Credentials:</span>
            </div>
            <p>
              Username: <code className="font-mono font-bold text-[#f8fafc]">dev</code> • Password: <code className="font-mono font-bold text-[#f8fafc]">123123123</code>
            </p>
          </div>
        </Card>

        {/* Back Link */}
        <div className="text-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-xs text-[#94a3b8] hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <LoginForm />;
}
