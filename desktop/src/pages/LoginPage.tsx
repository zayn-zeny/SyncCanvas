import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSignup, setIsSignup] = useState(false);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignup) {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) { setError(err.message); return; }
        setError('Check your email to confirm your account, then sign in.');
        setIsSignup(false);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #f5f3ff, #fff)' }}>
      <div style={{ width: 380, background: '#fff', borderRadius: 20, padding: 36, boxShadow: '0 8px 40px rgba(105,101,219,0.12)', border: '1px solid rgba(105,101,219,0.1)' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, background: '#6965db', borderRadius: 14, marginBottom: 12 }}>
            <span style={{ color: '#fff', fontSize: 22, fontWeight: 700, fontFamily: 'Kalam, cursive' }}>S</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1e1e1e' }}>{isSignup ? 'Create account' : 'Welcome back'}</h1>
          <p style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>SyncCanvas Desktop</p>
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: error.includes('email') ? '#f0fdf4' : '#fff1f2', color: error.includes('email') ? '#166534' : '#be123c', borderRadius: 10, fontSize: 13, border: `1px solid ${error.includes('email') ? '#bbf7d0' : '#fecdd3'}` }}>
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Email</label>
            <input
              type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', transition: 'border-color 0.15s' }}
              onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = '#6965db'; }}
              onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = '#e5e7eb'; }}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Password</label>
            <input
              type="password" required value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', transition: 'border-color 0.15s' }}
              onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = '#6965db'; }}
              onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = '#e5e7eb'; }}
              placeholder="Your password"
            />
          </div>
          <button
            type="submit" disabled={loading}
            style={{ background: '#6965db', color: '#fff', border: 'none', borderRadius: 10, padding: '12px', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.65 : 1, marginTop: 4 }}
          >
            {loading ? 'Loading…' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 13, color: '#6b7280', marginTop: 20 }}>
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <button onClick={() => { setIsSignup(!isSignup); setError(null); }}
            style={{ color: '#6965db', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
            {isSignup ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}
