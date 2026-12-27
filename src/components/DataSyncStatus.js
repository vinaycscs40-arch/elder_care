import React from 'react';
import './DataSyncStatus.css';

const STATUS_TEXT = {
  loading: 'Loading your saved data from Supabase…',
  saving: 'Saving changes to your account…',
  synced: 'Saved to your Supabase account',
  error: 'Cloud sync failed. Your changes may only be saved on this device. Check your connection and Supabase table/RLS setup.',
  local: 'Supabase is unavailable; data is stored only on this device.',
};

export default function DataSyncStatus({ status }) {
  if (!status || status === 'synced') return null;
  return (
    <p className={`data-sync-status data-sync-${status}`} role={status === 'error' ? 'alert' : 'status'}>
      {STATUS_TEXT[status] || STATUS_TEXT.error}
    </p>
  );
}
