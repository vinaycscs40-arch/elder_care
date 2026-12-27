import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import './AuthScreen.css';

const PASSWORD_MIN_LENGTH = process.env.NODE_ENV === 'development' ? 6 : 8;

export default function PasswordRecoveryScreen({ onComplete }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Use a password with at least ${PASSWORD_MIN_LENGTH} characters.`);
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword('');
      onComplete();
    } catch (updateError) {
      setError(updateError.message || 'Could not update your password. Request a new reset link and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="recovery-title">
        <div className="auth-brand"><span aria-hidden="true">💙</span> ElderCare <b>AI</b></div>
        <p className="auth-eyebrow">Secure account recovery</p>
        <h1 id="recovery-title">Choose a new password</h1>
        <p className="auth-description">Enter a new password for your account. Use at least {PASSWORD_MIN_LENGTH} characters.</p>
        <form onSubmit={submit}>
          <label className="auth-label" htmlFor="new-password">New password</label>
          <div className="auth-password-wrap">
            <input id="new-password" className="auth-input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required value={password} onChange={event => setPassword(event.target.value)} placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`} />
            <button className="auth-password-toggle" type="button" onClick={() => setShowPassword(visible => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
          {error && <p className="auth-feedback auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
        </form>
      </section>
    </main>
  );
}
