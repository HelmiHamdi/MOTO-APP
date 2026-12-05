import { Redirect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

export default function Index() {
  const role = useAuth().session?.user.role;
  if (role === 'client') return <Redirect href="/home" />;
  if (role === 'driver') return <Redirect href="/dashboard" />;
  if (role === 'admin') return <Redirect href="/admin" />;
  return <Redirect href="/welcome" />;
}
