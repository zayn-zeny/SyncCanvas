'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Mail } from 'lucide-react';

export default function VerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const uid = sessionStorage.getItem('pending_2fa_user_id');
    const em = sessionStorage.getItem('pending_2fa_email');
    if (!uid) {
      router.replace('/login');
      return;
    }
    setUserId(uid);
    setEmail(em);
  }, [router]);

  function handleCodeChange(index: number, value: string) {
    // Accept only digits
    const digit = value.replace(/\D/g, '').slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);

    // Auto-advance
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newCode = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newCode[i] = pasted[i];
    }
    setCode(newCode);
    const lastFilled = Math.min(pasted.length, 5);
    inputRefs.current[lastFilled]?.focus();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      setError('Please enter the complete 6-digit code.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code: fullCode }),
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Invalid or expired code.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      sessionStorage.removeItem('pending_2fa_user_id');
      sessionStorage.removeItem('pending_2fa_email');

      // Small delay for success feedback
      setTimeout(() => router.push('/dashboard'), 800);
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!userId || !email) return;
    setResending(true);
    setError(null);

    try {
      const res = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, email }),
      });

      if (!res.ok) {
        setError('Failed to resend. Please wait a moment and try again.');
      } else {
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch {
      setError('Failed to resend code.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4"
            style={{ background: 'var(--accent-light)' }}
          >
            <Mail size={22} style={{ color: 'var(--accent)' }} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--ui-text)' }}>
            Check your email
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--ui-muted)' }}>
            We sent a 6-digit code to{' '}
            <span className="font-medium" style={{ color: 'var(--ui-text)' }}>
              {email || 'your email'}
            </span>
          </p>
        </div>

        {error && (
          <div
            className="mb-4 px-4 py-3 rounded-xl text-sm"
            style={{ background: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3' }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="mb-4 px-4 py-3 rounded-xl text-sm"
            style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}
          >
            ✓ Verified! Redirecting to your dashboard…
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-digit-${index}`}
                  ref={(el) => { inputRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-14 text-center text-2xl font-bold rounded-xl outline-none transition-all duration-150"
                  style={{
                    border: `2px solid ${digit ? 'var(--accent)' : 'var(--ui-border)'}`,
                    color: 'var(--ui-text)',
                    background: digit ? 'var(--accent-light)' : 'white',
                    boxShadow: digit ? '0 0 0 3px rgba(105,101,219,0.12)' : 'none',
                  }}
                  autoComplete="off"
                />
              ))}
            </div>
          </div>

          <button
            id="verify-submit"
            type="submit"
            disabled={loading || success}
            className="btn-primary w-full"
            style={loading || success ? { opacity: 0.65, cursor: 'not-allowed', transform: 'none', boxShadow: 'none' } : {}}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Verifying…
              </>
            ) : (
              'Verify code'
            )}
          </button>
        </form>

        <p className="text-center text-sm mt-6" style={{ color: 'var(--ui-muted)' }}>
          Didn&apos;t receive a code?{' '}
          <button
            id="verify-resend"
            onClick={handleResend}
            disabled={resending}
            className="font-semibold transition-colors"
            style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            {resending ? 'Sending…' : 'Resend code'}
          </button>
        </p>
      </div>
    </div>
  );
}
