import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  Archive,
  LayoutDashboard,
  LogOut,
  Ellipsis,
  Menu,
  Moon,
  Sparkles,
  Sun,
  Users,
  CalendarClock,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSignOut } from "@/hooks/useSignOut";
import { useProfile, useSignedUrl, useUpdateProfile } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationsMenu } from "@/components/NotificationsMenu";
import { GlobalSearch, SearchTrigger } from "@/components/GlobalSearch";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { to: "/calendar", label: "Календарь", icon: CalendarDays },
  { to: "/clients", label: "Клиенты", icon: Users },
  { to: "/services", label: "Услуги", icon: Sparkles },
  { to: "/schedule", label: "График", icon: CalendarClock },
  { to: "/analytics", label: "Аналитика", icon: BarChart3 },
  { to: "/archive", label: "Журнал отмен", icon: Archive },
];

const BOTTOM_NAV = [
  { to: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { to: "/calendar", label: "Календарь", icon: CalendarDays },
  { to: "/clients", label: "Клиенты", icon: Users },
  { to: "/services", label: "Услуги", icon: Sparkles },
] as const;

const MORE_SECTIONS = ["/schedule", "/analytics", "/archive"];

function BottomNav({ onMore }: { onMore: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const moreActive = MORE_SECTIONS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-xl items-stretch">
        {BOTTOM_NAV.map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-full px-3 py-1.5 transition-colors duration-200",
                    active ? "bg-primary/10" : "bg-transparent",
                  )}
                >
                  <item.icon className="size-5" />
                  <span className="leading-none">{item.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button
            type="button"
            onClick={onMore}
            aria-current={moreActive ? "page" : undefined}
            className={cn(
              "flex h-14 w-full flex-col items-center justify-center text-[11px] font-medium transition-colors",
              moreActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex flex-col items-center gap-1 rounded-full px-3 py-1.5 transition-colors duration-200",
                moreActive ? "bg-primary/10" : "bg-transparent",
              )}
            >
              <Ellipsis className="size-5" />
              <span className="leading-none">Ещё</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}


function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
            )}
          >
            <item.icon className="size-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: profile } = useProfile();
  const { data: avatarUrl } = useSignedUrl(profile?.avatar_url);
  const updateProfile = useUpdateProfile();
  const signOut = useSignOut();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const theme = profile?.theme === "dark" ? "dark" : "light";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const name = profile?.full_name?.trim() || "Мастер";

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">
              Karine <span className="text-success dark:text-primary">CRM</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Записи и клиенты</p>
          </div>
        </div>
        <NavLinks />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" hideClose className="flex w-72 flex-col gap-0 px-4 py-6">
              <div className="mb-6 flex items-center justify-between px-2">
                <SheetTitle className="text-base leading-none">
                  Karine <span className="text-success dark:text-primary">CRM</span>
                </SheetTitle>
                <SheetClose className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                  <X className="size-4" />
                  <span className="sr-only">Закрыть меню</span>
                </SheetClose>
              </div>
              <div className="flex-1 overflow-y-auto">
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signOut();
                  }}
                  className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground"
                >
                  <LogOut className="size-[18px]" />
                  Выйти
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={updateProfile.isPending}
                  aria-label={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
                  title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
                  onClick={() =>
                    updateProfile.mutate({ theme: theme === "dark" ? "light" : "dark" })
                  }
                  className="size-9 shrink-0 rounded-lg"
                >
                  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="hidden flex-1 sm:block">
            <SearchTrigger onClick={() => setSearchOpen(true)} />
          </div>
          <div className="flex-1 sm:hidden" />

          <NotificationsMenu />

          <Link
            to="/profile"
            aria-label="Профиль"
            title={name}
            className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="size-9 border border-border">
              {avatarUrl ? <AvatarImage src={avatarUrl} className="object-cover" /> : null}
              <AvatarFallback className="bg-secondary text-xs font-semibold">
                {name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 lg:pb-12">{children}</main>
      </div>

      <BottomNav onMore={() => setMobileOpen(true)} />

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
