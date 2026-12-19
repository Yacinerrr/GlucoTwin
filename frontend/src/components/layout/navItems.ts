import { Moon, Activity, Syringe, User, UtensilsCrossed } from "lucide-react";

// Routes are unchanged. Labels are translation keys.
export const NAV_ITEMS = [
  { to: "/dashboard", label: "nav.today", icon: Activity },
  { to: "/food", label: "nav.meals", icon: UtensilsCrossed },
  { to: "/insights", label: "nav.insulin", icon: Syringe },
  { to: "/ramadan", label: "nav.ramadan", icon: Moon },
  { to: "/profile", label: "nav.profile", icon: User },
] as const;

export const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "nav.today",
  "/food": "nav.meals",
  "/insights": "nav.insulin",
  "/ramadan": "nav.ramadan",
  "/profile": "nav.profile",
};
