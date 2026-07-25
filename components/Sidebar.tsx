"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tag,
  CreditCard,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/",             label: "Dashboard",    icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/categories",   label: "Categories",   icon: Tag },
  { href: "/accounts",     label: "Accounts",     icon: CreditCard },
  { href: "/reports",      label: "Reports",      icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-[200px] shrink-0 bg-[#0a0a0a] border-r border-[#1e1e1e] min-h-screen">
        {/* Wordmark */}
        <div className="px-5 py-6">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-[#7c5cfc] flex items-center justify-center">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 2h3.5a1.5 1.5 0 0 1 0 3H2V2zm0 3h4a1.5 1.5 0 0 1 0 3H2V5z" fill="white"/>
              </svg>
            </div>
            <span className="text-[13px] font-semibold tracking-wide text-[#f0f0f0]">
              Sahit's Budget
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150",
                  active
                    ? "bg-[#7c5cfc14] text-[#f0f0f0]"
                    : "text-[#666] hover:text-[#c0c0c0] hover:bg-[#141414]"
                )}
              >
                <Icon
                  className={cn(
                    "h-[15px] w-[15px] shrink-0 transition-colors",
                    active ? "text-[#7c5cfc]" : "text-[#555] group-hover:text-[#999]"
                  )}
                />
                {label}
                {active && (
                  <div className="ml-auto h-1.5 w-1.5 rounded-full bg-[#7c5cfc]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#1e1e1e]">
          <p className="text-[13px] text-[#333] tracking-wide">PERSONAL</p>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0a] border-t border-[#1e1e1e] flex">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex-1 flex flex-col items-center gap-1 py-3 text-[14px] font-medium transition-colors",
                active ? "text-[#7c5cfc]" : "text-[#444]"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
