"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, Phone, Calendar, BarChart3,
  Settings, CreditCard, MessageSquare, Globe, Link as LinkIcon,
  ChevronLeft, ChevronRight, Building2, LogOut, Zap,
  Activity, Webhook, UserPlus, Home, RadioTower, Star,
  FileText, IndianRupee, Bell, Search, CalendarDays, FileSpreadsheet,
  Send,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useAuthStore } from "../../stores/auth.store";
import { serverLogout } from "../../lib/api";
import { Lock } from "lucide-react";
import { canAccessFeature } from "./FeatureGate";
import { FEATURES } from "../../lib/feature-flags";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  adminOnly?: boolean;
  requiredPlan?: string; // Plan required to access this feature
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: "Leads", href: "/dashboard/leads", icon: <Users className="w-5 h-5" /> },
  { label: "Pipeline", href: "/dashboard/leads/pipeline", icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: "Calls", href: "/dashboard/calls", icon: <Phone className="w-5 h-5" /> },
  { label: "Voice AI", href: "/dashboard/voice", icon: <RadioTower className="w-5 h-5" />, requiredPlan: "GROWTH" },
  { label: "Bookings", href: "/dashboard/bookings", icon: <Calendar className="w-5 h-5" /> },
  { label: "Properties", href: "/dashboard/properties", icon: <Home className="w-5 h-5" /> },
  { label: "Messages", href: "/dashboard/messages", icon: <MessageSquare className="w-5 h-5" /> },
  { label: "Campaigns", href: "/dashboard/campaigns", icon: <Zap className="w-5 h-5" />, requiredPlan: "PRO" },
  { label: "WA Templates", href: "/dashboard/campaigns/whatsapp-templates", icon: <MessageSquare className="w-5 h-5" />, requiredPlan: "PRO" },
  { label: "Analytics", href: "/dashboard/analytics", icon: <BarChart3 className="w-5 h-5" /> },
  { label: "Territories", href: "/dashboard/territories", icon: <Globe className="w-5 h-5" />, requiredPlan: "GROWTH" },
  { label: "Documents", href: "/dashboard/documents", icon: <FileText className="w-5 h-5" /> },
  { label: "Payment Links", href: "/dashboard/payment-links", icon: <IndianRupee className="w-5 h-5" /> },
  { label: "Calendar Sync", href: "/dashboard/calendar-sync", icon: <CalendarDays className="w-5 h-5" /> },
  { label: "Sheets Sync", href: "/dashboard/sheets-sync", icon: <FileSpreadsheet className="w-5 h-5" /> },
  { label: "Lead Forwarding", href: "/dashboard/forwarding", icon: <Send className="w-5 h-5" /> },
  { label: "Transcript Search", href: "/dashboard/transcript-search", icon: <Search className="w-5 h-5" /> },
  { label: "Notif. Preferences", href: "/dashboard/notification-preferences", icon: <Bell className="w-5 h-5" /> },
  { label: "Integrations", href: "/dashboard/integrations", icon: <LinkIcon className="w-5 h-5" /> },
  { label: "Referrals", href: "/dashboard/referrals", icon: <Star className="w-5 h-5" /> },
  { label: "Team", href: "/dashboard/team", icon: <UserPlus className="w-5 h-5" />, requiredPlan: "GROWTH" },
  { label: "Settings", href: "/dashboard/settings", icon: <Settings className="w-5 h-5" /> },
  { label: "Billing", href: "/dashboard/billing", icon: <CreditCard className="w-5 h-5" /> },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
  { label: "Clients", href: "/admin/clients", icon: <Building2 className="w-5 h-5" /> },
  { label: "Territories", href: "/admin/territories", icon: <Globe className="w-5 h-5" /> },
  { label: "Integration Health", href: "/admin/health", icon: <Activity className="w-5 h-5" /> },
  { label: "Forwarding", href: "/admin/forwarding", icon: <Send className="w-5 h-5" /> },
  { label: "Queues", href: "/admin/queues", icon: <Activity className="w-5 h-5" /> },
  { label: "Webhooks", href: "/admin/webhooks", icon: <Webhook className="w-5 h-5" /> },
  { label: "WhatsApp", href: "/admin/whatsapp", icon: <MessageSquare className="w-5 h-5" /> },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";

  // T16: campaigns are a Pro surface that can be paused without deleting the
  // feature. Default-on, so this is a no-op unless the env var says "false".
  const CAMPAIGN_HREFS = ["/dashboard/campaigns", "/dashboard/campaigns/whatsapp-templates"];
  const items = (isAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS).filter(
    (item) => FEATURES.campaigns || !CAMPAIGN_HREFS.includes(item.href)
  );
  const planBadge = user?.plan || "TRIAL";
  const currentPlan = planBadge;

  return (
    <motion.aside
      animate={{ width: isOpen ? 240 : 64 }}
      className="h-screen bg-surface/85 backdrop-blur-xl border-r border-line flex flex-col overflow-hidden shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-line">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand to-brand-deep flex items-center justify-center shadow-[0_0_16px_rgba(242,140,69,0.3)]">
                <Zap className="w-4 h-4 text-canvas" />
              </div>
              <span className="text-[16px] font-display font-bold text-ink">Converza</span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg hover:bg-canvas transition-colors"
        >
          {isOpen ? (
            <ChevronLeft className="w-4 h-4 text-ink-soft" />
          ) : (
            <ChevronRight className="w-4 h-4 text-ink-soft" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {items.map((item) => {
          // The Dashboard root must match exactly; "startsWith" made Dashboard
          // highlight on every /dashboard/* page alongside the real page.
          const isRoot = item.href === "/dashboard" || item.href === "/admin/dashboard";
          const isActive = isRoot
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          const isLocked = item.requiredPlan ? !canAccessFeature(currentPlan, item.requiredPlan) : false;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-200 relative",
                isActive
                  ? "bg-brand/12 text-brand shadow-[inset_0_0_0_1px_rgba(242,140,69,0.2),0_0_16px_-4px_rgba(242,140,69,0.25)]"
                  : isLocked
                  ? "text-ink-soft cursor-not-allowed"
                  : "text-ink-soft hover:bg-canvas hover:text-ink"
              )}
              onClick={(e) => isLocked ? e.preventDefault() : undefined}
              title={isLocked ? `Requires ${item.requiredPlan} plan` : item.label}
            >
              <span className="shrink-0 relative">
                {item.icon}
                {isLocked && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-canvas flex items-center justify-center">
                    <Lock className="w-2.5 h-2.5 text-ink-soft" />
                  </span>
                )}
              </span>
              <AnimatePresence>
                {isOpen && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className={cn("truncate", isLocked && "opacity-50")}
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {isLocked && isOpen && (
                <span className="ml-auto text-[10px] uppercase tracking-wider text-ink-soft">
                  {item.requiredPlan}
                </span>
              )}
              {item.badge && isOpen && (
                <span className="ml-auto bg-danger text-white text-[11px] rounded-full px-1.5 py-0.5">
                  {item.badge}
                </span>
              )}
              {/* Active left border */}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-5 bg-brand rounded-r-full shadow-[0_0_8px_var(--accent-primary)]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom: User section */}
      <div className="border-t border-line p-3">
        {isOpen ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand to-brand-deep flex items-center justify-center flex-shrink-0 shadow-[0_0_16px_rgba(242,140,69,0.25)]">
                <span className="text-canvas text-[13px] font-bold">
                  {(user?.name || user?.businessName || "U")[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-ink truncate">
                  {user?.businessName || user?.name || "User"}
                </p>
                <span className={cn(
                  "text-[11px] font-medium",
                  planBadge === "PRO" ? "text-brand" :
                  planBadge === "GROWTH" ? "text-brand" : "text-ink-soft"
                )}>
                  {planBadge}
                </span>
              </div>
            </div>
            <button
              onClick={serverLogout}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[12px] text-ink-soft hover:text-danger hover:bg-canvas transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={serverLogout}
            className="flex items-center justify-center w-full p-2 rounded-lg text-ink-soft hover:text-danger hover:bg-canvas transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Admin switch to broker view */}
      {isAdmin && isOpen && (
        <div className="px-4 py-2 border-t border-line">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-[12px] text-ink-soft hover:text-ink transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Switch to Broker View
          </Link>
        </div>
      )}
    </motion.aside>
  );
}
