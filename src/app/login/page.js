'use client';

import { useRouter } from 'next/navigation';
import AuthModal from '@/components/AuthModal';

export default function LoginPage() {
  const router = useRouter();

  return (
    <AuthModal
      mode="page"
      onAuthSuccess={() => {
        router.push('/');
        router.refresh();
      }}
    />
  );
}
