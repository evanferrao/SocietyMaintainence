import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { Role } from '@/lib/types';

export default async function HomePage() {
  const session = await getSessionUser();

  if (!session) {
    redirect('/login');
  }

  if (session.role === Role.ADMIN) {
    redirect('/admin');
  }

  redirect('/dashboard');
}
