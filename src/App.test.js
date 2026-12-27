import { render, screen } from '@testing-library/react';
import AuthScreen from './pages/AuthScreen';

test('shows Supabase setup instructions when the app is not configured', async () => {
  render(<AuthScreen configured={false} />);
  expect(screen.getByRole('heading', { name: /connect supabase/i })).toBeInTheDocument();
});
