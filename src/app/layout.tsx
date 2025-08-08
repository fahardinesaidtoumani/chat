import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ServiceWorkerRegistration } from '@/components/ServiceWorkerRegistration'
import NotificationPrompt from '@/components/notifications/NotificationPrompt'
import GuestNotificationPrompt from '@/components/notifications/GuestNotificationPrompt'
import DiagnosticButtonLink from '@/components/notifications/DiagnosticButtonLink'
import MobileOnlyRedirect from '@/components/MobileOnlyRedirect'
import { SafeAreaProvider } from '@/components/SafeAreaProvider'
import { UserStatusManager } from '@/components/UserStatusManager'
import { VoiceCallProvider } from '@/contexts/VoiceCallContext'

export { viewport } from './viewport'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Chat FhrCreate',
  description: 'Application de messagerie instantanée avec WebAuthn et PWA',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Chat FhrCreate'
  },
  formatDetection: {
    telephone: false
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <head>
        {/* PWA Meta Tags */}
        <meta name="application-name" content="Chat FhrCre@te" />
        <meta name="apple-mobile-web-app-title" content="Chat FhrCreate" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />

        {/* Icons */}
        <link rel="icon" href="/icons/icon-32x32.png" sizes="32x32" />
        <link rel="icon" href="/icons/icon-192x192.png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/icons/icon-180x180.png" />
      </head>
      <body className={`${inter.className} antialiased`}>
        <SafeAreaProvider>
          <VoiceCallProvider>
            <MobileOnlyRedirect />
            <ServiceWorkerRegistration />
            <UserStatusManager />
            {/* Composants pour les notifications */}
            <NotificationPrompt />

            <div id="root">{children}</div>
          </VoiceCallProvider>
        </SafeAreaProvider>

        {/* Overlay pour les notifications de connexion */}
        <div id="connection-status" className="fixed top-4 right-4 z-50"></div>

        {/* Overlay pour les notifications push */}
        <div id="push-notifications" className="fixed bottom-4 left-4 z-50"></div>
      </body>
    </html>
  )
}