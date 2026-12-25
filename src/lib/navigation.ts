import { Compass, type LucideIcon } from "lucide-react";

export type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const navigationItems: NavigationItem[] = [
  { href: "/", label: "Explorar", icon: Compass },
];

export function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || (href === "/" && pathname === "/overview");
}
