import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import './AuthScreen.css';

const PASSWORD_MIN_LENGTH = process.env.NODE_ENV === 'development' ? 6 : 8;

export default function AuthScreen({ configured }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resendWait, setResendWait] = useState(0);

  useEffect(() => {
    if (resendWait <= 0) return undefined;
    const timer = window.setTimeout(() => setResendWait(wait => Math.max(0, wait - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendWait]);

  const explainAuthError = (authError, action) => {
    const details = `${authError.code || ''} ${authError.message || ''}`.toLowerCase();
    if (details.includes('email_not_confirmed')) {
      setPendingConfirmation(true);
      return 'Confirm your email using the link in your inbox before signing in.';
    }
    if (details.includes('over_email_send_rate_limit') || details.includes('email rate limit') || details.includes('rate limit exceeded')) {
      setPendingConfirmation(true);
      return 'Supabase temporarily limited confirmation emails. Stop retrying and check your inbox. The built-in email service is restricted; custom SMTP is needed to send reliably to general users.';
    }
    if (details.includes('email address not authorized')) {
      return 'Supabase’s built-in email sender only sends to authorized project-team addresses. Configure custom SMTP to send confirmation emails to other addresses.';
    }
    if (action === 'login' && (details.includes('invalid login credentials') || details.includes('invalid_credentials'))) {
      return 'Email or password is incorrect. If this account was just created, confirm its email first.';
    }
    return authError.message || 'Authentication failed. Please try again.';
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!configured) {
      setError('Add your Supabase URL and publishable/anon key to .env.local, then restart the frontend.');
      return;
    }
    if (mode === 'signup' && password.length < PASSWORD_MIN_LENGTH) {
      setError(`Use a password with at least ${PASSWORD_MIN_LENGTH} characters.`);
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email, password });
        if (authError) throw authError;
        if (data.session) {
          setMessage('Account created. You are now signed in.');
        } else {
          setMessage('Account created. Check your email to confirm your address, then sign in.');
          setPendingConfirmation(true);
          setResendWait(60);
          setMode('login');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
    } catch (authError) {
      const details = `${authError.code || ''} ${authError.message || ''}`.toLowerCase();
      if (mode === 'signup' && (details.includes('over_email_send_rate_limit') || details.includes('email rate limit') || details.includes('rate limit exceeded'))) {
        setPendingConfirmation(true);
        setResendWait(60);
        setMode('login');
      }
      setError(explainAuthError(authError, mode));
    } finally {
      setBusy(false);
    }
  };

  const resendConfirmation = async () => {
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Enter your account email above first.');
      return;
    }
    setBusy(true);
    try {
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
      if (resendError) throw resendError;
      setMessage('If this account needs confirmation, a new link will be sent. Check your inbox and spam folder.');
      setResendWait(60);
    } catch (resendError) {
      setError(explainAuthError(resendError, 'resend'));
      setResendWait(60);
    } finally {
      setBusy(false);
    }
  };

  const sendPasswordReset = async () => {
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Enter your account email above first.');
      return;
    }

    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setMessage('If an account exists for this email, Supabase will send a password-reset link. Check your inbox and spam folder.');
    } catch (resetError) {
      setError(explainAuthError(resetError, 'reset'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand"><span aria-hidden="true">💙</span> ElderCare <b>AI</b></div>
        <p className="auth-eyebrow">A safer, personal care space</p>
        <h1 id="auth-title">{configured ? (mode === 'login' ? 'Welcome back' : 'Create your account') : 'Connect Supabase'}</h1>
        <p className="auth-description">
          {configured
            ? 'Sign in to securely access your care reminders, contacts, and health diary.'
            : 'Set the Supabase project settings to enable account access and cloud sync.'}
        </p>

        {!configured ? (
          <div className="auth-setup-note">
            <strong>Setup required</strong>
            <p>Create .env.local in the project root and add REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY. Restart npm start after saving.</p>
            <p>Run the SQL setup file in your Supabase project before signing in.</p>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist" aria-label="Account options">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); setMessage(''); }}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setError(''); setMessage(''); }}>Create account</button>
            </div>
            <form onSubmit={submit}>
              <label className="auth-label" htmlFor="auth-email">Email address</label>
              <input id="auth-email" className="auth-input" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
              <label className="auth-label" htmlFor="auth-password">Password</label>
              <div className="auth-password-wrap">
                <input id="auth-password" className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'signup' ? PASSWORD_MIN_LENGTH : undefined} required value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === 'signup' ? `At least ${PASSWORD_MIN_LENGTH} characters` : 'Your password'} />
                <button className="auth-password-toggle" type="button" onClick={() => setShowPassword(visible => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
              {error && <p className="auth-feedback auth-error" role="alert">{error}</p>}
              {message && <p className="auth-feedback auth-success" role="status">{message}</p>}
              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'login' ? 'Sign in securely' : 'Create account'}
              </button>
              {mode === 'login' && (
                <button className="auth-link" type="button" onClick={sendPasswordReset} disabled={busy}>
                  Forgot password?
                </button>
              )}
              {pendingConfirmation && mode === 'login' && (
                <button className="auth-resend" type="button" onClick={resendConfirmation} disabled={busy || resendWait > 0}>
                  {resendWait > 0 ? `Wait ${resendWait}s to resend confirmation` : 'Resend confirmation email'}
                </button>
              )}
            </form>
            <p className="auth-privacy">Your health and care data is private to your account.</p>
          </>
        )}
      </section>
    </main>
  );
}
