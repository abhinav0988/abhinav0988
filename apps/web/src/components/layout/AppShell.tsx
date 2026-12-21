import { lazy, Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Heart, Bell, CalendarDays, ChevronDown, ChevronRight, LogOut, Menu, Search, Settings, Terminal, X } from 'lucide-react';
import type { Notification } from '@progressstack/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { inAppTz, timeAgo } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { BrandMark } from '@/features/auth/BrandMark';
import { UserAvatar } from '@/components/shared/badges';
import { OfflineBanner } from '@/components/shared/QueryState';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/misc';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/overlay';
import { NAV_CARE, NAV_DEV, NAV_GROUPS, type NavItem } from './nav';

const CommandMenu = lazy(() => import('./CommandMenu').then((m) => ({ default: m.CommandMenu })));

function NavEntry({ item, onNavigate, collapsed }: { item: NavItem; onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/' || item.to === '/self-care'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex min-w-0 items-center rounded-xl py-2 text-[13.5px] font-medium transition',
          collapsed ? 'justify-center px-2' : 'gap-3 px-3',
          isActive ? 'nav-active text-white' : 'text-sidebar-foreground/80 hover:bg-white/8 hover:text-white',
        )
      }
    >
      <item.icon className="size-[18px] shrink-0" />
      {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
    </NavLink>
  );
}

function Sidebar({
  onNavigate,
  onClose,
  mobile,
  closeButtonRef,
}: {
  onNavigate?: () => void;
  onClose?: () => void;
  mobile?: boolean;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const { user, preferences } = useAuth();
  const { pathname } = useLocation();
  // Mobile drawer is always expanded; desktop respects the collapse preference.
  const collapsed = !mobile && preferences?.sidebarStyle === 'collapsed';
  const inDev = NAV_DEV.some((i) => pathname.startsWith(i.to));
  const [careOpen, setCareOpen] = useState(pathname.startsWith('/self-care'));
  const [devOpen, setDevOpen] = useState(inDev);
  return (
    <aside
      data-testid={mobile ? 'mobile-sidebar' : 'desktop-sidebar'}
      className={cn(
        'sidebar-bg relative flex flex-col overflow-hidden text-white',
        mobile ? 'h-dvh w-full' : cn('h-full transition-[width]', collapsed ? 'w-[72px]' : 'w-60'),
      )}
    >
      {!collapsed && (
        <svg className="pointer-events-none absolute inset-x-0 bottom-24 h-72 w-full opacity-30" viewBox="0 0 240 280" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 C60 80 120 180 240 110 L240 280 L0 280Z" fill={`url(#${mobile ? 'sb-wave-m' : 'sb-wave'})`} />
          <path d="M0 170 C80 130 150 230 240 160" stroke="rgb(167 139 250 / 0.5)" strokeWidth="1" fill="none" />
          <defs>
            <linearGradient id={mobile ? 'sb-wave-m' : 'sb-wave'} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6d5dfc" stopOpacity="0.55" />
              <stop offset="1" stopColor="#6d5dfc" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      )}
      <div className={cn('relative flex items-start gap-2 pb-5 pt-5', collapsed ? 'justify-center px-2' : 'px-5')}>
        <Link to="/" onClick={onNavigate} className={cn('min-w-0', collapsed && 'flex justify-center')} title={collapsed ? 'ProgressStack' : undefined}>
          <BrandMark light compact={collapsed} />
        </Link>
        {mobile && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      <nav className={cn('scrollbar-thin relative flex-1 space-y-1 overflow-y-auto overflow-x-hidden pb-3', collapsed ? 'px-2' : 'px-3')}>
        {NAV_GROUPS.map(group => (
          <div key={group.label} className="space-y-1 pt-2">
            {!collapsed && <p className="px-3 pb-1 text-[10px] uppercase tracking-wider font-semibold text-sidebar-foreground/50">{group.label}</p>}
            {group.items.map(item => <NavEntry key={item.to} item={item} onNavigate={onNavigate} collapsed={collapsed} />)}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setDevOpen(!devOpen)}
          title={collapsed ? 'Dev Journal' : undefined}
          className={cn(
            'mt-3 flex w-full min-w-0 items-center rounded-xl py-2 text-[13.5px] font-medium text-sidebar-foreground/60 hover:bg-white/8 hover:text-white',
            collapsed ? 'justify-center px-2' : 'gap-3 px-3',
          )}
          aria-expanded={devOpen}
        >
          <Terminal className="size-[18px] shrink-0" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate text-left">Dev Journal</span>
              <ChevronDown className={cn('size-4 shrink-0 transition', devOpen && 'rotate-180')} />
            </>
          )}
        </button>
        {devOpen && (
          <div className={cn('min-w-0 space-y-1', !collapsed && 'ml-4 border-l border-white/10 pl-2')}>
            {NAV_DEV.map((item) => (
              <NavEntry key={item.to} item={item} onNavigate={onNavigate} collapsed={collapsed} />
            ))}
          </div>
        )}
        <button type="button" onClick={() => setCareOpen(!careOpen)} aria-expanded={careOpen} title="Self-Care" className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-white/10">
          <Heart className="size-[18px] shrink-0" />{!collapsed && <><span className="flex-1 text-left">Self-Care</span><ChevronDown className="size-4" /></>}
        </button>
        {careOpen && <div className={cn('space-y-1', !collapsed && 'ml-4 border-l border-white/10 pl-2')}>{NAV_CARE.map(item => <NavEntry key={item.to} item={item} onNavigate={onNavigate} collapsed={collapsed} />)}</div>}
      </nav>
      <div className={cn('shrink-0 pb-4', collapsed ? 'px-2' : 'px-3')}>
        {user && (
          <Link
            to="/settings"
            onClick={onNavigate}
            title={collapsed ? user.fullName : undefined}
            className={cn('flex min-w-0 items-center overflow-hidden rounded-2xl bg-white/8', collapsed ? 'justify-center p-2' : 'gap-3 p-2.5')}
          >
            <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={34} />
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1 overflow-hidden">
                  <p className="truncate text-sm font-medium">{user.fullName}</p>
                  <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-sidebar-foreground/70" />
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
        <button
          type="button"
          className="relative inline-flex size-11 items-center justify-center rounded-xl hover:bg-muted"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          {(data?.unread ?? 0) > 0 && (
            <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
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

function Topbar({
  onMenu,
  onSearch,
  menuButtonRef,
  menuExpanded,
}: {
  onMenu: () => void;
  onSearch: () => void;
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
  menuExpanded?: boolean;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="premium-topbar sticky top-0 z-30 flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-4 md:px-6">
      <button
        ref={menuButtonRef}
        type="button"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
        onClick={onMenu}
        aria-label="Open menu"
        aria-expanded={menuExpanded ?? false}
        aria-controls="mobile-navigation"
      >
        <Menu className="size-5" />
      </button>
      <button
        type="button"
        onClick={onSearch}
        aria-label="Search"
        className={cn(
          'flex h-10 min-w-0 items-center gap-2 rounded-xl border bg-card/90 text-sm text-muted-foreground shadow-sm hover:border-ring/50',
          // Compact icon trigger on narrow phones so notifications stay fully visible.
          'w-full max-w-sm flex-1 px-3 max-[430px]:size-11 max-[430px]:max-w-none max-[430px]:flex-none max-[430px]:justify-center max-[430px]:px-0',
        )}
      >
        <Search className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left max-[430px]:hidden">Search companies, topics, notes...</span>
      </button>
      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-2">
        <span className="mr-2 hidden items-center gap-2 text-sm font-medium md:flex" data-testid="header-date">
          <CalendarDays className="size-4" /> {format(inAppTz(), 'EEE, dd MMM yyyy')}
        </span>
        <Notifications />
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account menu"
              className="inline-flex size-11 items-center justify-center gap-2 rounded-xl hover:bg-muted sm:h-auto sm:w-auto sm:justify-start sm:p-1 sm:pr-2"
            >
              <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={32} />
              <span className="hidden text-sm font-medium sm:inline">{user.fullName.split(' ')[0]}</span>
              <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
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
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  // Lock page scroll / horizontal overflow while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [mobileOpen]);

  // Escape closes drawer; focus moves to close control on open and returns to menu on close.
  useEffect(() => {
    if (mobileOpen) {
      wasOpenRef.current = true;
      const t = window.setTimeout(() => closeButtonRef.current?.focus(), 0);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMobileOpen(false);
      };
      document.addEventListener('keydown', onKey);
      return () => {
        window.clearTimeout(t);
        document.removeEventListener('keydown', onKey);
      };
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [mobileOpen]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="size-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="flex h-full overflow-x-hidden">
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>
      {mobileOpen && (
        <>
          <div
            data-testid="mobile-sidebar-backdrop"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <div
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed top-0 left-0 z-50 h-dvh w-[min(84vw,280px)] max-w-[280px] shadow-2xl transition-transform duration-200 ease-out lg:hidden"
          >
            <Sidebar mobile onNavigate={closeMobile} onClose={closeMobile} closeButtonRef={closeButtonRef} />
          </div>
        </>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-gradient-to-br from-[#f3f4ff] via-background to-[#f4efff] dark:from-background dark:via-background dark:to-background">
        <Topbar
          onMenu={() => setMobileOpen(true)}
          onSearch={() => setSearchOpen(true)}
          menuButtonRef={menuButtonRef}
          menuExpanded={mobileOpen}
        />
        <OfflineBanner />
        <main className="scrollbar-thin flex-1 overflow-x-hidden overflow-y-auto px-3 pt-2 pb-6 sm:px-4 md:px-6">
          <div className="mx-auto w-full min-w-0 max-w-[1500px]">
            <Outlet />
          </div>
        </main>
      </div>
      {/* Always mounted so Cmd/Ctrl+K works even when the menu is closed. */}
      <Suspense fallback={null}>
        <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
      </Suspense>
    </div>
  );
}
