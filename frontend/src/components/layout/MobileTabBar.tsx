import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
import { NAV_ITEMS } from "./navItems";

/** Bottom tab bar for phones and tablets (below lg). */
export function MobileTabBar() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/60 bg-paper/70 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] lg:hidden">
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
                    className={`relative isolate grid h-7 w-12 place-items-center rounded-full ${isActive ? "text-paper" : ""}`}>
                    {isActive && (
                      <motion.span
                        layoutId="tabbar-active"
                        aria-hidden
                        className="absolute inset-0 -z-10 rounded-full bg-forest"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                  </span>
                  {t(label)}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
