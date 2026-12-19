import { Moon, Activity, Syringe, User, UtensilsCrossed } from "lucide-react";

// Routes are unchanged; only the labels are plainer.
export const NAV_ITEMS = [
  { to: "/dashboard", label: "Today", icon: Activity },
  { to: "/food", label: "Meals", icon: UtensilsCrossed },
  { to: "/insights", label: "Insulin", icon: Syringe },
  { to: "/ramadan", label: "Ramadan", icon: Moon },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Today",
  "/food": "Meals",
  "/insights": "Insulin",
  "/ramadan": "Ramadan",
  "/profile": "Profile",
};
