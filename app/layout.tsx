import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { ThemeProvider } from '@/components/ThemeProvider';
import { getSessionUser } from '@/lib/auth';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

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
    <html lang="en" className={`${inter.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('society-theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (stored === 'dark' || (!stored && prefersDark)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-[#e8ede9] dark:bg-[#121611] text-[#252923] dark:text-[#e8ede9] min-h-screen flex flex-col antialiased selection:bg-[#8ba079]/30 selection:text-[#252923] dark:selection:text-[#e8ede9]">
        <ThemeProvider>
          <Navbar user={user} />
          <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-8 py-8">
            {children}
          </main>
          <footer className="bg-[#ffffff] dark:bg-[#1a201a] border-t border-[#cad5c7] dark:border-[#262f24] py-6 text-center text-[13px] text-[#576353] dark:text-[#9fae9d] transition-colors">
            <div className="max-w-[1240px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8ba079]" />
                <span>SocietyTrack</span>
              </div>
              <p>© {new Date().getFullYear()} Society Maintenance & Operations</p>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
