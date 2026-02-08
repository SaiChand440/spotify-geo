import { Redirect } from 'expo-router';
import { useAuth } from '@/src/spotify/auth-context';

export default function Index() {
  const { isLoggedIn, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isLoggedIn) return <Redirect href="/login" />;
  return <Redirect href="/(tabs)" />;
}
