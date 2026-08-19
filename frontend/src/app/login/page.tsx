'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Building2, Eye, EyeOff, Home, Key, Mail, ChevronRight } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { role: 'Owner', email: 'owner@property.com' },
    { role: 'Manager', email: 'manager1@property.com' },
    { role: 'Worker', email: 'electrician@property.com' },
    { role: 'Tenant', email: 'tenant1@property.com' },
  ];

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#FAFBF9] dark:bg-background selection:bg-primary/30">
      
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[50%] rounded-full bg-[#5A8D7A]/10 blur-[120px] pointer-events-none" />
      
      <div className="relative w-full max-w-[440px] px-6 py-12 z-10">
        
        {/* Glassmorphic Card */}
        <div className="backdrop-blur-xl bg-white/70 dark:bg-card/70 border border-white/20 dark:border-border shadow-2xl rounded-3xl p-8 sm:p-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
          
          {/* Logo & Header */}
          <div className="flex flex-col items-center mb-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6B9A87] to-[#4F7C6A] shadow-lg shadow-primary/30 mb-5 relative group">
              <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 rounded-2xl transition-opacity duration-300"></div>
              <Building2 className="h-8 w-8 text-white relative z-10 transition-transform duration-500 group-hover:scale-110" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome back</h1>
            <p className="text-sm text-muted-foreground mt-2 font-medium">Enter your credentials to access your account</p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger animate-in fade-in zoom-in-95">
              <div className="h-1.5 w-1.5 rounded-full bg-danger flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-semibold text-foreground/90 ml-1">
                Email
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full rounded-xl border border-border/60 bg-white/50 dark:bg-background/50 pl-10 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-semibold text-foreground/90 ml-1">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                  <Key className="h-4 w-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded-xl border border-border/60 bg-white/50 dark:bg-background/50 pl-10 pr-10 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full rounded-xl bg-gradient-to-r from-[#6B9A87] to-[#4F7C6A] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-primary/30 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none transition-all duration-300 overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <span className="relative flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Quick Demo Login Section */}
          <div className="mt-10">
            <div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-border/60"></div>
              <span className="flex-shrink-0 mx-4 text-xs font-medium text-muted-foreground uppercase tracking-widest">Demo Access</span>
              <div className="flex-grow border-t border-border/60"></div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mt-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  onClick={() => { setEmail(account.email); setPassword('password123'); }}
                  className="group relative flex flex-col items-start rounded-xl border border-border/50 bg-white/40 dark:bg-background/40 p-3 hover:bg-primary/5 hover:border-primary/30 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                >
                  <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">{account.role}</span>
                  <span className="text-[10px] text-muted-foreground truncate w-full text-left mt-0.5">{account.email}</span>
                </button>
              ))}
            </div>
          </div>
          
        </div>
        
        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-8 font-medium">
          Property Handling System © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
