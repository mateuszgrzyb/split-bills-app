import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Users } from "lucide-react";

import { useAuth } from "@/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/theme";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/groups", label: "Groups", icon: Users },
];

export function Logo({ className }) {
  return (
    <Link
      to="/"
      className={cn(
        "text-2xl font-extrabold tracking-tighter text-primary",
        className,
      )}
    >
      split-bills
    </Link>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    // leave the protected route first, or RequireAuth bounces us to /login
    navigate("/", { replace: true });
    logout();
  }

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="flex shrink-0 items-center gap-2 border-b bg-sidebar px-4 py-3 md:sticky md:top-0 md:h-svh md:w-60 md:flex-col md:items-stretch md:border-r md:border-b-0 md:px-4 md:py-8">
        <Logo className="mr-auto md:mx-2 md:mb-10" />

        <nav className="flex gap-1 md:flex-col">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  isActive &&
                    "bg-sidebar-accent font-semibold text-sidebar-accent-foreground",
                )
              }
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 md:mt-auto md:border-t md:pt-4">
          <Avatar className="hidden md:flex">
            <AvatarFallback className="bg-accent font-semibold text-primary">
              {user.username.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 flex-1 truncate text-sm font-medium md:block">
            {user.username}
          </span>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Log out"
            title="Log out"
            onClick={handleLogout}
          >
            <LogOut />
          </Button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
