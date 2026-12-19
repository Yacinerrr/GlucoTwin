import { LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/Authcontext";
import { Wordmark } from "../brand/Mark";
import { NAV_ITEMS } from "./navItems";

/** Desktop navigation (lg and up). Mobile uses MobileTabBar. */
export function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-paper px-4 py-6 lg:flex">
      <div className="px-2">
        <Wordmark />
      </div>

      <nav aria-label="Main" className="mt-10 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                "group relative flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] transition-colors",
                isActive
                  ? "bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]"
                  : "text-ink-2 hover:bg-line/70 hover:text-ink",
              ].join(" ")
            }>
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden
                    className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-range"
                  />
                )}
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-line px-2 pt-4">
        <p className="truncate text-sm font-medium text-ink">
          {user?.full_name || "Signed in"}
        </p>
        <p className="text-sm capitalize text-ink-3">{user?.role}</p>
        <button
          type="button"
          onClick={logout}
          className="-mx-2 mt-3 flex min-h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-control px-2 text-sm text-ink-2 hover:bg-line hover:text-ink">
          <LogOut size={16} aria-hidden />
          Log out
        </button>
      </div>
    </aside>
  );
}
