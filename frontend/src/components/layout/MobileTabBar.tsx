import { NavLink } from "react-router-dom";
import { NAV_ITEMS } from "./navItems";

/** Bottom tab bar for phones and tablets (below lg). */
export function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] transition-colors",
                  isActive ? "font-medium text-ink" : "text-ink-3 hover:text-ink",
                ].join(" ")
              }>
              {({ isActive }) => (
                <>
                  <span
                    className={`grid h-7 w-12 place-items-center rounded-full ${isActive ? "bg-range-soft text-range-strong" : ""}`}>
                    <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
