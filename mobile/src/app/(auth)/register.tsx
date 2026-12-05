import { useLocalSearchParams } from 'expo-router';
import { AuthForm } from '@/components/shared/AuthForm';

export default function Register() {
  const { role } = useLocalSearchParams<{ role?: string }>();
  return <AuthForm mode="register" role={role === 'driver' ? 'driver' : 'client'} />;
}
