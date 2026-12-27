import React, { useState, useEffect } from 'react';
import './App.css';
import Home from './pages/Home';
import AIAssistant from './pages/AIAssistant';
import MedicineReminder from './pages/MedicineReminder';
import EmergencySOS from './pages/EmergencySOS';
import DailyActivities from './pages/DailyActivities';
import FamilyContacts from './pages/FamilyContacts';
import HealthDiary from './pages/HealthDiary';
import AgentDashboard from './pages/AgentDashboard';
import AuthScreen from './pages/AuthScreen';
import PasswordRecoveryScreen from './pages/PasswordRecoveryScreen';
import { isSupabaseConfigured, supabase } from './lib/supabase';

const NAV_ITEMS = [
  { id: 'home',       label: '🏠 Home',            icon: '🏠' },
  { id: 'assistant',  label: '🤖 AI Assistant',     icon: '🤖' },
  { id: 'medicine',   label: '💊 Medicine',         icon: '💊' },
  { id: 'sos',        label: '🆘 Emergency SOS',    icon: '🆘' },
  { id: 'activities', label: '📅 Daily Activities', icon: '📅' },
  { id: 'contacts',   label: '👨‍👩‍👧 Family Contacts',  icon: '👨‍👩‍👧' },
  { id: 'diary',      label: '📓 Health Diary',     icon: '📓' },
  { id: 'agents',     label: '🧠 Agent Hub',         icon: '🧠' },
];

function App() {
  const [activePage, setActivePage] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return undefined;
    }

    const queryParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (queryParams.get('type') === 'recovery' || hashParams.get('type') === 'recovery') {
      setRecoveryMode(true);
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error('Could not restore the Supabase session.', error);
      setSession(data?.session || null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      if (event === 'SIGNED_OUT') setRecoveryMode(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id;

  const renderPage = () => {
    switch (activePage) {
      case 'home':       return <Home navigate={setActivePage} userId={userId} />;
      case 'assistant':  return <AIAssistant />;
      case 'medicine':   return <MedicineReminder userId={userId} />;
      case 'sos':        return <EmergencySOS userId={userId} />;
      case 'activities': return <DailyActivities userId={userId} />;
      case 'contacts':   return <FamilyContacts userId={userId} />;
      case 'diary':      return <HealthDiary userId={userId} />;
      case 'agents':     return <AgentDashboard />;
      default:           return <Home navigate={setActivePage} />;
    }
  };

  if (authLoading) {
    return <main className="auth-page"><p role="status">Loading your secure session…</p></main>;
  }

  if (recoveryMode) {
    return <PasswordRecoveryScreen onComplete={() => {
      window.history.replaceState({}, document.title, window.location.pathname);
      setRecoveryMode(false);
      setActivePage('home');
    }} />;
  }

  if (!session) return <AuthScreen configured={isSupabaseConfigured} />;

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Could not sign out.', error);
  };

  return (
    <div className="app-wrapper">
      {/* TOP HEADER */}
      <header className="app-header">
        <div className="header-logo">
          <span className="logo-icon">💙</span>
          <span className="logo-text">ElderCare <span className="logo-ai">AI</span></span>
        </div>
        <nav className="desktop-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-btn ${activePage === item.id ? 'nav-btn-active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button className="hamburger" onClick={() => setMenuOpen(o => !o)} aria-label="Menu">
          {menuOpen ? '✕' : '☰'}
        </button>
        <button className="btn btn-outline btn-sm" onClick={signOut} aria-label="Sign out">
          Sign out
        </button>
      </header>

      {/* MOBILE MENU */}
      {menuOpen && (
        <div className="mobile-menu">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`mobile-nav-btn ${activePage === item.id ? 'mobile-nav-active' : ''}`}
              onClick={() => { setActivePage(item.id); setMenuOpen(false); }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* PAGE CONTENT */}
      <main className="app-main">
        {renderPage()}
      </main>

      {/* BOTTOM NAV (mobile) */}
      <nav className="bottom-nav">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            className={`bottom-nav-btn ${activePage === item.id ? 'bottom-nav-active' : ''}`}
            onClick={() => setActivePage(item.id)}
          >
            <span className="bottom-nav-icon">{item.icon}</span>
            <span className="bottom-nav-label">{item.label.split(' ').slice(1).join(' ')}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
