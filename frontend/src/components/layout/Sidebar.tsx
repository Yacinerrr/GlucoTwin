import { useTranslation } from "react-i18next";
import { LogOut } from "lucide-react";
import { motion } from "motion/react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/Authcontext";
import { Wordmark } from "../brand/Mark";
import { NAV_ITEMS } from "./navItems";

/** Desktop navigation (lg and up). Mobile uses MobileTabBar. */
export function Sidebar() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-e border-white/60 bg-paper/55 backdrop-blur-xl px-4 py-6 lg:flex">
      <Link to="/" aria-label={t("nav.home")} className="self-start rounded-full px-2">
        <Wordmark />
      </Link>

      <nav aria-label={t("nav.main")} className="isolate mt-10 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                "group relative flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] transition-colors",
                isActive
                  ? "font-medium text-paper"
                  : "text-ink-2 hover:bg-mint hover:text-forest",
              ].join(" ")
            }>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-full bg-forest"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                {t(label)}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-line px-2 pt-4">
        <p className="truncate text-sm font-medium text-ink">
          {user?.full_name || t("shell.signedIn")}
        </p>
        <p className="text-sm text-ink-3">{user?.role && t(`shell.roles.${user.role}`)}</p>
        <button
          type="button"
          onClick={logout}
          className="-mx-2 mt-3 flex min-h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-control px-2 text-sm text-ink-2 hover:bg-mint hover:text-forest">
          <LogOut size={16} aria-hidden />
          {t("shell.logOut")}
        </button>
      </div>
    </aside>
  );
}
