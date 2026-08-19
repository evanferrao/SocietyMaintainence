import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Society Maintenance Tracker',
  description: 'Simple and reliable society maintenance & complaints tracking portal for residents and management',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionUser();
  let user = null;

  if (session) {
    user = {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
    };
  }

  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased">
        <Navbar user={user} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SocietyTrack • Society Maintenance Tracker System</p>
        </footer>
      </body>
    </html>
  );
}
