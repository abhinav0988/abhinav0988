import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Bell, CalendarDays, ChevronDown, ChevronRight, LogOut, Menu, Search, Settings, Terminal, X } from 'lucide-react';
import type { Notification } from '@progressstack/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { BrandMark } from '@/features/auth/BrandMark';
import { UserAvatar } from '@/components/shared/badges';
import { OfflineBanner } from '@/components/shared/QueryState';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/misc';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/overlay';
import { NAV_DEV, NAV_MAIN, type NavItem } from './nav';

const CommandMenu = lazy(() => import('./CommandMenu').then((m) => ({ default: m.CommandMenu })));

function NavEntry({ item, onNavigate, collapsed }: { item: NavItem; onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex items-center rounded-xl py-2 text-[13.5px] font-medium transition',
          collapsed ? 'justify-center px-2' : 'gap-3 px-3',
          isActive ? 'nav-active text-white' : 'text-sidebar-foreground/80 hover:bg-white/8 hover:text-white',
        )
      }
    >
      <item.icon className="size-[18px] shrink-0" />
      {!collapsed && item.label}
    </NavLink>
  );
}

const SIDEBAR_HIDDEN = new Set(['/tasks']);

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, preferences } = useAuth();
  const { pathname } = useLocation();
  const collapsed = preferences?.sidebarStyle === 'collapsed';
  const inDev = NAV_DEV.some((i) => pathname.startsWith(i.to));
  const [devOpen, setDevOpen] = useState(inDev);
  return (
    <aside className={cn('sidebar-bg relative flex h-full flex-col overflow-hidden text-white transition-[width]', collapsed ? 'w-[72px]' : 'w-60')}>
      {!collapsed && (
        <svg className="pointer-events-none absolute inset-x-0 bottom-24 h-72 w-full opacity-30" viewBox="0 0 240 280" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 C60 80 120 180 240 110 L240 280 L0 280Z" fill="url(#sb-wave)" />
          <path d="M0 170 C80 130 150 230 240 160" stroke="rgb(167 139 250 / 0.5)" strokeWidth="1" fill="none" />
          <defs>
            <linearGradient id="sb-wave" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6d5dfc" stopOpacity="0.55" />
              <stop offset="1" stopColor="#6d5dfc" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      )}
      <div className={cn('relative pb-5 pt-5', collapsed ? 'px-2' : 'px-5')}>
        <Link to="/" onClick={onNavigate} className={cn(collapsed && 'flex justify-center')} title={collapsed ? 'ProgressStack' : undefined}>
          <BrandMark light compact={collapsed} />
        </Link>
      </div>
      <nav className={cn('scrollbar-thin relative flex-1 space-y-1 overflow-y-auto pb-3', collapsed ? 'px-2' : 'px-3')}>
        {NAV_MAIN.filter((i) => !SIDEBAR_HIDDEN.has(i.to) || pathname === i.to).map((item) => (
          <NavEntry key={item.to} item={item} onNavigate={onNavigate} collapsed={collapsed} />
        ))}
        <button
          onClick={() => setDevOpen(!devOpen)}
          title={collapsed ? 'Dev Journal' : undefined}
          className={cn(
            'mt-3 flex w-full items-center rounded-xl py-2 text-[13.5px] font-medium text-sidebar-foreground/60 hover:bg-white/8 hover:text-white',
            collapsed ? 'justify-center px-2' : 'gap-3 px-3',
          )}
          aria-expanded={devOpen}
        >
          <Terminal className="size-[18px] shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Dev Journal</span>
              <ChevronDown className={cn('size-4 transition', devOpen && 'rotate-180')} />
            </>
          )}
        </button>
        {devOpen && (
          <div className={cn('space-y-1', !collapsed && 'ml-4 border-l border-white/10 pl-2')}>
            {NAV_DEV.map((item) => (
              <NavEntry key={item.to} item={item} onNavigate={onNavigate} collapsed={collapsed} />
            ))}
          </div>
        )}
      </nav>
      <div className={cn('pb-4', collapsed ? 'px-2' : 'px-3')}>
        {user && (
          <Link
            to="/settings"
            onClick={onNavigate}
            title={collapsed ? user.fullName : undefined}
            className={cn('flex items-center rounded-2xl bg-white/8', collapsed ? 'justify-center p-2' : 'gap-3 p-2.5')}
          >
            <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={34} />
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user.fullName}</p>
                  <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
                </div>
                <ChevronRight className="size-4 text-sidebar-foreground/70" />
              </>
            )}
          </Link>
        )}
      </div>
    </aside>
  );
}

function Notifications() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<{ items: Notification[]; unread: number }>('/notifications'),
    refetchInterval: 5 * 60_000,
  });
  const markAll = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const open = async (n: Notification) => {
    if (!n.readAt) await api.patch(`/notifications/${n.id}/read`, {});
    qc.invalidateQueries({ queryKey: ['notifications'] });
    if (n.link) navigate(n.link);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative rounded-xl p-2 hover:bg-muted" aria-label="Notifications">
          <Bell className="size-5" />
          {(data?.unread ?? 0) > 0 && (
            <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
              {Math.min(9, data!.unread)}
            </span>
          )}
        </button>
      </PopoverTrigger>
            <PopoverContent className="w-[min(24rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-semibold">Notifications</span>
          <Button variant="link" size="sm" onClick={() => markAll.mutate()}>
            Mark all as read
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {!data?.items.length && <p className="p-6 text-center text-sm text-muted-foreground">You're all caught up.</p>}
          {data?.items.map((n) => (
            <button key={n.id} onClick={() => open(n)} className="flex w-full items-start gap-3 border-b px-4 py-3 text-left last:border-0 hover:bg-muted">
              <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-primary')} />
              <span className="flex-1">
                <span className="block text-sm">{n.title}</span>
                <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Topbar({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 px-4 md:px-6">
      <button className="rounded-lg p-2 hover:bg-muted lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu className="size-5" />
      </button>
      <button
        onClick={onSearch}
        className="flex h-10 w-full max-w-sm items-center gap-2 rounded-xl border bg-card/90 px-3 text-sm text-muted-foreground shadow-sm hover:border-ring/50"
      >
        <Search className="size-4" />
        <span className="flex-1 truncate text-left">Search companies, topics, notes...</span>
      </button>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <span className="mr-2 hidden items-center gap-2 text-sm font-medium md:flex">
          <CalendarDays className="size-4" /> {format(new Date(), 'EEE, dd MMM yyyy')}
        </span>
        <Notifications />
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-muted">
              <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={32} />
              <span className="hidden text-sm font-medium sm:inline">{user.fullName.split(' ')[0]}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => navigate('/settings')}>
                <Settings /> Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                destructive
                onSelect={async () => {
                  await logout();
                  navigate('/login');
                }}
              >
                <LogOut /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}

export function AppShell() {
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="size-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="flex h-full">
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full shadow-2xl">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
          <button className="flex-1 bg-slate-950/40" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="m-4 size-6 text-white" />
          </button>
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-gradient-to-br from-[#f3f4ff] via-background to-[#f4efff] dark:from-background dark:via-background dark:to-background">
        <Topbar onMenu={() => setMobileOpen(true)} onSearch={() => setSearchOpen(true)} />
        <OfflineBanner />
        <main className="scrollbar-thin flex-1 overflow-y-auto px-4 pt-2 pb-6 md:px-6">
          <div className="mx-auto max-w-[1500px]">
            <Outlet />
          </div>
        </main>
      </div>
      {searchOpen && (
        <Suspense fallback={null}>
          <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}
    </div>
  );
}
