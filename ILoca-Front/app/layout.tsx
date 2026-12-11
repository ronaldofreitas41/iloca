import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { AvisosProvider } from '@/components/ui/avisos-provider'
import { CarregamentoProvider } from '@/components/ui/carregamento-provider'
import { DeleteAuthorizationProvider } from '@/components/ui/delete-authorization-provider'
import { OrientacaoPdfProvider } from '@/components/ui/orientacao-pdf-provider'
import { SessaoGuard } from '@/components/ui/sessao-guard'
import { MarcaDagua } from '@/components/ui/marca-dagua'
import { Inter } from 'next/font/google'
import { SCRIPT_TEMA } from '@/lib/tema-script'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: 'iloca · Gestão inteligente de locadoras',
  description: 'Operação, contratos, frota e financeiro em um só lugar.',
  generator: 'iloca',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#0f1b2d',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className={`dark bg-background ${inter.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <script
          type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }}
        />
        <SessaoGuard />
        <MarcaDagua />
        <DeleteAuthorizationProvider>
          <OrientacaoPdfProvider>{children}</OrientacaoPdfProvider>
        </DeleteAuthorizationProvider>
        <AvisosProvider />
        <CarregamentoProvider />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
