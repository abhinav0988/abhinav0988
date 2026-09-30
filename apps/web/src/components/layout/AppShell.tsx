import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Bell, CalendarDays, ChevronDown, ChevronRight, LogOut, Menu, Moon, Search, Settings, Sun, Target, X } from 'lucide-react';
import type { Notification } from '@progressstack/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { BrandMark } from '@/features/auth/AuthPages';
import { UserAvatar } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/misc';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/overlay';
import { CommandMenu } from './CommandMenu';
import { NAV_DEV, NAV_MAIN, NAV_SETTINGS, type NavItem } from './nav';

function NavEntry({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition',
          isActive ? 'nav-active text-white' : 'text-sidebar-foreground/80 hover:bg-white/8 hover:text-white',
        )
      }
    >
      <item.icon className="size-[18px]" />
      {item.label}
    </NavLink>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  return (
    <aside className="sidebar-bg flex h-full w-60 flex-col text-white">
      <div className="px-5 pt-5 pb-4">
        <Link to="/" onClick={onNavigate}>
          <BrandMark light />
        </Link>
      </div>
      <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {NAV_MAIN.map((item) => (
          <NavEntry key={item.to} item={item} onNavigate={onNavigate} />
        ))}
        <p className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-foreground/50 uppercase">Dev Journal</p>
        {NAV_DEV.map((item) => (
          <NavEntry key={item.to} item={item} onNavigate={onNavigate} />
        ))}
        <div className="pt-2">
          <NavEntry item={NAV_SETTINGS} onNavigate={onNavigate} />
        </div>
      </nav>
      <div className="space-y-3 px-3 pb-4">
        <Link
          to="/targets"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-r from-blue-600/40 to-violet-600/40 p-3 text-xs"
        >
          <Target className="size-6 text-violet-200" />
          <span className="flex-1 leading-tight">
            Stay Consistent
            <br />
            Achieve More
          </span>
          <ChevronRight className="size-4" />
        </Link>
        {user && (
          <Link to="/settings" onClick={onNavigate} className="flex items-center gap-3 rounded-2xl bg-white/8 p-2.5">
            <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.fullName}</p>
              <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
            </div>
            <ChevronRight className="size-4 text-sidebar-foreground/70" />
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
      <PopoverContent className="w-96 p-0">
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
  const { user, preferences, updatePreferences, logout } = useAuth();
  const navigate = useNavigate();
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6">
      <button className="rounded-lg p-2 hover:bg-muted lg:hidden" onClick={onMenu} aria-label="Open menu">
        <Menu className="size-5" />
      </button>
      <button
        onClick={onSearch}
        className="flex h-10 w-full max-w-md items-center gap-2 rounded-xl border bg-card px-3 text-sm text-muted-foreground shadow-sm hover:border-ring/50"
      >
        <Search className="size-4" />
        <span className="flex-1 truncate text-left">Search companies, applications, study topics, notes...</span>
        <kbd className="hidden rounded-md border bg-muted px-1.5 text-[10px] sm:inline">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <span className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
          <CalendarDays className="size-4 text-primary" /> {format(new Date(), 'EEE, dd MMM yyyy')}
        </span>
        <button
          className="rounded-xl p-2 hover:bg-muted"
          aria-label="Toggle theme"
          onClick={() => updatePreferences({ theme: isDark ? 'light' : 'dark', primaryColor: preferences?.primaryColor as never })}
        >
          {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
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
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar onMenu={() => setMobileOpen(true)} onSearch={() => setSearchOpen(true)} />
        <main className="scrollbar-thin flex-1 overflow-y-auto px-4 py-6 md:px-6">
          <div className="mx-auto max-w-[1500px]">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
