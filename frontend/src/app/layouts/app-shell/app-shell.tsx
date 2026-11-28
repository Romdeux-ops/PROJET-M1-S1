import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useEffect } from 'react'

import { useSession } from '@/lib/auth/session'

import { CelebrationHost } from './celebration-host'
import { CommandMenu } from './command-menu'
import { InstallBanner } from './install-banner'
import { MobileNav } from './mobile-nav'
import { OfflineBanner } from './offline-banner'
import { RouteProgress } from './route-progress'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

export function AppShell() {
  const token = useSession((s) => s.token)
  const navigate = useNavigate()
  const pathname = useLocation({ select: (l) => l.pathname })

  // Session perdue (deconnexion, 401 du backend) : retour a l'accueil.
  useEffect(() => {
    if (!token) void navigate({ to: '/', replace: true })
  }, [token, navigate])

  return (
    <div className="relative flex min-h-dvh">
      <a
        href="#contenu"
        className="fixed top-3 left-3 z-[100] -translate-y-20 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg transition-transform focus:translate-y-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
      >
        Aller au contenu
      </a>
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 right-[8%] size-[28rem] animate-float rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-[-8rem] left-[22%] size-[26rem] animate-float-slow rounded-full bg-chart-2/10 blur-3xl" />
      </div>
      <RouteProgress />
      <Sidebar />
      <MobileNav />
      <CommandMenu />
      <CelebrationHost />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <OfflineBanner />
        <InstallBanner />
        <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="page-stagger mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
