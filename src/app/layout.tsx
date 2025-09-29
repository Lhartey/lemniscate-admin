import { Outfit } from 'next/font/google';
import './globals.css';

import { SidebarProvider } from '@/context/SidebarContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { Toaster } from 'react-hot-toast';

const outfit = Outfit({
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${outfit.className} dark:bg-gray-900`}>
        <ThemeProvider>
          <AuthProvider>
            <SidebarProvider>{children}</SidebarProvider>
          </AuthProvider>
        </ThemeProvider>
        <Toaster 
          position="top-center"
          reverseOrder={false}
          gutter={8}
          containerClassName="toast-container"
          containerStyle={{
            zIndex: 999999,
          }}
          toastOptions={{
            // Default options
            className: '',
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
              zIndex: 999999,
            },
            // Default options for specific types
            success: {
              duration: 3000,
              style: {
                background: '#D1FAE5',
                color: '#065F46',
                fontWeight: '500',
                zIndex: 999999,
              },
            },
            error: {
              duration: 4000,
              style: {
                background: '#FEE2E2',
                color: '#DC2626',
                fontWeight: '500',
                zIndex: 999999,
              },
            },
          }}
        />
      </body>
    </html>
  );
}
