import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav, Logo, Sidebar, ThemeToggle } from './Nav'

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/80 px-4 py-3 backdrop-blur-xl md:hidden">
          <Logo />
          <ThemeToggle />
        </header>
        <main key={pathname} className="mx-auto w-full max-w-5xl animate-fade-up px-4 pt-6 pb-28 sm:px-6 md:px-10 md:pt-10 md:pb-16">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
