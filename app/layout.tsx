import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Today in Public Data',
  description:
    'Find out what’s happening in public data on any day in the past, present, or future.',
  metadataBase: new URL('https://publicdata.today'),
  manifest: '/manifest.json',
  openGraph: {
    title: 'Today in Public Data',
    description: 'What’s happening in public data today?',
    url: 'https://publicdata.today/',
    images: [{ url: '/tipd.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', creator: '@sighrobot' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121217' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
