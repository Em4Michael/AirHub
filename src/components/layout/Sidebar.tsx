"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types";
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  ChevronDown,
  ChevronRight,
  BarChart2,
  Award,
  Building2,
  UserCheck,
  TrendingUp,
  DollarSign,
  Shield,
  Star,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Briefcase,
  UserCog,
  BarChart,
  Activity,
  ClipboardList,   // ← NEW: for Transcription Analyst group
  Layers,
  ArrowUpRight,
  HelpCircle,
} from "lucide-react";

interface NavItem {
  label: string;
  href?: string;
  icon: React.ReactNode;
  roles?: UserRole[];
  badge?: string;
  children?: NavItem[];
  requireAnalyst?: boolean;
  requireTranscription?: boolean;  // ← NEW
  adminOnly?: boolean;
  requireUsRater?: boolean;
  superOnly?: boolean;
  raterOnly?: boolean;
}

interface SidebarProps {
  collapsed: boolean;
  onCollapsedChange: (v: boolean) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onCollapsedChange,
  mobileOpen,
  onMobileClose,
}) => {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const isAdmin =
    user?.role === UserRole.ADMIN || user?.role === UserRole.SUPERADMIN;

  // Badge checks
  const hasAnalyst       = !!(user as any)?.analystBadge       || isAdmin;
  const hasTranscription = !!(user as any)?.transcriptionBadge || isAdmin;  // ← NEW

  const hasUsRater = !!(user as any)?.usraterBadge || isAdmin;

  const toggleGroup = (label: string) =>
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));

  const isActive = (href?: string) => {
    if (!href) return false;
    // "Quiz" also covers a single question, but not the setup page.
    if (href === "/dashboard/usrater/quiz")
      return pathname.startsWith(href) && !pathname.startsWith(`${href}/admin`);
    if (
      href === "/dashboard/user" ||
      href === "/dashboard/admin" ||
      href === "/dashboard/superadmin" ||
      href === "/dashboard/analyst" ||
      href === "/dashboard/transcription" ||
      href === "/dashboard/usrater"
    )
      return pathname === href;
    return pathname.startsWith(href);
  };

  // ── Nav definition ─────────────────────────────────────────────────────────

  const multimangoAdmin: NavItem[] = [
    {
      label: "Admin Dashboard",
      href: "/dashboard/admin",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: "Users",
      href:
        user?.role === UserRole.SUPERADMIN
          ? "/dashboard/superadmin/users"
          : "/dashboard/admin/users",
      icon: <Users className="w-4 h-4" />,
    },
    {
      label: "Profiles",
      href: "/dashboard/admin/profiles",
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      label: "Entries",
      href: "/dashboard/admin/entries",
      icon: <FileText className="w-4 h-4" />,
    },
    {
      label: "Pending",
      href: "/dashboard/admin/pending",
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      label: "Rankings",
      href: "/dashboard/admin/rankings",
      icon: <Award className="w-4 h-4" />,
    },
    {
      label: "Top Earners",
      href: "/dashboard/admin/topEarners",
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      label: "Reassign",
      href: "/dashboard/admin/reassign",
      icon: <UserCog className="w-4 h-4" />,
    },
  ];

  const multimangoWorker: NavItem[] = [
    { label: "Dashboard", href: "/dashboard/user", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Profiles", href: "/dashboard/user/profiles", icon: <Building2 className="w-4 h-4" /> },
    { label: "Entries", href: "/dashboard/user/entries", icon: <FileText className="w-4 h-4" /> },
    { label: "Earnings", href: "/dashboard/user/bank", icon: <DollarSign className="w-4 h-4" /> },
    { label: "Top Earners", href: "/dashboard/user/topEarners", icon: <Award className="w-4 h-4" /> },
  ];

  const NAV_ITEMS: NavItem[] = [
    // Superadmin
    {
      label: "Super Dashboard",
      href: "/dashboard/superadmin",
      icon: <Shield className="w-5 h-5" />,
      roles: [UserRole.SUPERADMIN],
    },
    {
      label: "Benchmarks",
      href: "/dashboard/superadmin/benchmarks",
      icon: <BarChart className="w-5 h-5" />,
      roles: [UserRole.SUPERADMIN],
    },
    {
      label: "Bonuses",
      href: "/dashboard/superadmin/bonuses",
      icon: <Star className="w-5 h-5" />,
      roles: [UserRole.SUPERADMIN],
    },
    {
      label: "System",
      href: "/dashboard/superadmin/system",
      icon: <Activity className="w-5 h-5" />,
      roles: [UserRole.SUPERADMIN],
    },

    // ── US Rater (users with usraterBadge + admins) ──────────────────────────
    {
      label: "US Rater",
      icon: <Star className="w-5 h-5" />,
      requireUsRater: true,
      children: [
        { label: "Dashboard", href: "/dashboard/usrater", icon: <LayoutDashboard className="w-4 h-4" />, raterOnly: true },
        { label: "Top Raters", href: "/dashboard/usrater/top-raters", icon: <Award className="w-4 h-4" /> },
        { label: "Rating practice", href: "/dashboard/usrater/practice", icon: <FileText className="w-4 h-4" /> },
        { label: "Quiz", href: "/dashboard/usrater/quiz", icon: <HelpCircle className="w-4 h-4" /> },
        { label: "Quiz setup", href: "/dashboard/usrater/quiz/admin", icon: <HelpCircle className="w-4 h-4" />, adminOnly: true },
        { label: "Earnings", href: "/dashboard/usrater/earnings", icon: <DollarSign className="w-4 h-4" />, raterOnly: true },
        { label: "Administration", href: "/dashboard/usrater/admin", icon: <Shield className="w-4 h-4" />, adminOnly: true },
        { label: "Profiles & earnings", href: "/dashboard/usrater/profiles", icon: <Users className="w-4 h-4" />, adminOnly: true },
        { label: "Payroll", href: "/dashboard/usrater/payroll", icon: <Briefcase className="w-4 h-4" />, superOnly: true },
        { label: "Practice usage", href: "/dashboard/usrater/usage", icon: <TrendingUp className="w-4 h-4" />, superOnly: true },
      ],
    },

    // ── Multimango: admins manage it, workers use it ──────────────────────────
    {
      label: "Multimango",
      icon: <Layers className="w-5 h-5" />,
      children: isAdmin ? multimangoAdmin : multimangoWorker,
    },

    // ── Online Data Analyst (users with badge + admins) ──────────────────────
    {
      label: "Online Data Analyst",
      icon: <BarChart2 className="w-5 h-5" />,
      requireAnalyst: true,
      children: [
        {
          label: "Dashboard",
          href: "/dashboard/analyst",
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          label: "Profiles",
          href: "/dashboard/analyst/profiles",
          icon: <Building2 className="w-4 h-4" />,
        },
        {
          label: "Top Earners",
          href: "/dashboard/analyst/top-earners",
          icon: <Award className="w-4 h-4" />,
        },
        {
          label: "Administration",
          href: "/dashboard/analyst/admin",
          icon: <Shield className="w-4 h-4" />,
          adminOnly: true,
        },
        {
          label: "Accounts",
          href: "/dashboard/analyst/admin/accounts",
          icon: <Briefcase className="w-4 h-4" />,
          adminOnly: true,
        },
        {
          label: "Production",
          href: "/dashboard/analyst/admin/production",
          icon: <BarChart2 className="w-4 h-4" />,
          adminOnly: true,
        },
      ],
    },

    // ── Transcription Analyst (users with transcriptionBadge + admins) ────────
    {
      label: "Transcription Analyst",
      icon: <ClipboardList className="w-5 h-5" />,
      requireTranscription: true,   // ← controls visibility
      children: [
        {
          label: "Dashboard",
          href: "/dashboard/transcription/dashboard",
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          label: "Profiles",
          href: "/dashboard/transcription/profiles",
          icon: <Building2 className="w-4 h-4" />,
        },
        {
          label: "Top Earners",
          href: "/dashboard/transcription/top-earners",
          icon: <Award className="w-4 h-4" />,
        },
        {
          label: "Administration",
          href: "/dashboard/transcription/admin",
          icon: <Shield className="w-4 h-4" />,
          adminOnly: true,
        },
        {
          label: "Accounts",
          href: "/dashboard/transcription/admin/account",
          icon: <Briefcase className="w-4 h-4" />,
          adminOnly: true,
        },
        {
          label: "Production",
          href: "/dashboard/transcription/admin/production",
          icon: <BarChart2 className="w-4 h-4" />,
          adminOnly: true,
        },
      ],
    },

    // ── Account (workers) ────────────────────────────────────────────────────
    {
      label: "Settings",
      href: "/dashboard/user/settings",
      icon: <Settings className="w-5 h-5" />,
      roles: [UserRole.USER],
    },
  ];

  // ── Auto-open the group of the current page; close the mobile menu ──────────
  useEffect(() => {
    NAV_ITEMS.forEach((item) => {
      if (item.children?.some((c) => isActive(c.href))) {
        setOpenGroups((prev) => ({ ...prev, [item.label]: true }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, user?.role]);

  useEffect(() => {
    onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // While the mobile menu is open: Escape closes it and the page does not scroll.
  useEffect(() => {
    if (!mobileOpen || window.innerWidth >= 1024) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onMobileClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen, onMobileClose]);

  // ── Visibility filter ──────────────────────────────────────────────────────
  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.requireAnalyst)       return hasAnalyst;
    if (item.requireTranscription) return hasTranscription;  // ← NEW
    if (item.requireUsRater)       return hasUsRater;
    if (item.roles && user)        return item.roles.includes(user.role);
    return true;
  });

  // ── Render a single nav item ────────────────────────────────────────────────

  const renderItem = (item: NavItem): React.ReactNode => {
    if (item.adminOnly && !isAdmin) return null;
    if (item.superOnly && user?.role !== UserRole.SUPERADMIN) return null;
    if (item.raterOnly && isAdmin) return null;

    const hasChildren = !!item.children?.length;
    const isOpen = !!openGroups[item.label];
    const active = isActive(item.href);

    // ── Group with children ──────────────────────────────────────────────────
    if (hasChildren) {
      const anyChildActive = item.children!.some(
        (c) => isActive(c.href),
      );
      return (
        <div key={item.label}>
          <button
            onClick={() => {
              if (collapsed) onCollapsedChange(false);
              toggleGroup(item.label);
            }}
            className="nav-link"
            data-open={anyChildActive}
            aria-expanded={isOpen}
            title={collapsed ? item.label : undefined}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {!collapsed && (
              <>
                <span className="flex-1 text-left truncate">{item.label}</span>
                {isOpen ? (
                  <ChevronDown className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                )}
              </>
            )}
          </button>

          {!collapsed && isOpen && (
            <div
              className="mt-0.5 ml-5 pl-2 space-y-0.5 border-l"
              style={{ borderColor: "var(--shell-border)" }}
            >
              {item.children!.map((child) => renderItem(child))}
            </div>
          )}
        </div>
      );
    }

    // ── Leaf link ────────────────────────────────────────────────────────────
    if (!item.href) return null;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onMobileClose}
        title={collapsed ? item.label : undefined}
        className="nav-link"
        data-active={active}
        aria-current={active ? "page" : undefined}
      >
        <span className="flex-shrink-0">{item.icon}</span>
        {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
        {!collapsed && item.badge && (
          <span
            className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white flex-shrink-0"
            style={{ backgroundColor: "var(--accent-color)" }}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  // ── Build nav with section headings ────────────────────────────────────────

  const sectionOf = (item: NavItem) => {
    if (item.children) return "Projects";
    if (item.roles?.includes(UserRole.SUPERADMIN)) return "Super admin";
    return "Account";
  };

  const buildNav = () => {
    const elements: React.ReactNode[] = [];
    let current = "";

    visibleItems.forEach((item) => {
      const section = sectionOf(item);
      if (section !== current) {
        current = section;
        elements.push(
          collapsed ? (
            <div key={section} className="my-3 mx-2 h-px" style={{ backgroundColor: "var(--shell-border)" }} />
          ) : (
            <p key={section} className="px-3 pt-4 pb-1.5 text-xs font-semibold" style={{ color: "var(--shell-muted)" }}>
              {section}
            </p>
          ),
        );
      }
      elements.push(renderItem(item));
    });

    return elements;
  };

  // ── Small screens: card grid ───────────────────────────────────────────────
  const allowed = (item: NavItem) =>
    !(item.adminOnly && !isAdmin) &&
    !(item.superOnly && user?.role !== UserRole.SUPERADMIN) &&
    !(item.raterOnly && isAdmin);

  const renderCard = (item: NavItem): React.ReactNode => {
    const group = !!item.children;
    const isOpen = !!openGroups[item.label];
    const active = group ? item.children!.some((c) => isActive(c.href)) : isActive(item.href);
    const body = (
      <>
        <span className="menu-icon">{item.icon}</span>
        <span className="flex-1 min-w-0 text-left leading-tight">{item.label}</span>
        {group ? (
          <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        ) : (
          <ArrowUpRight className="w-4 h-4 flex-shrink-0 opacity-60" />
        )}
      </>
    );

    if (!group) {
      return (
        <Link key={item.href} href={item.href!} onClick={onMobileClose} className="menu-card"
          data-active={active} aria-current={active ? "page" : undefined}>
          {body}
        </Link>
      );
    }

    return (
      <div key={item.label} className="col-span-full">
        <button type="button" onClick={() => toggleGroup(item.label)} className="menu-card w-full"
          data-active={active} aria-expanded={isOpen}>
          {body}
        </button>
        {isOpen && (
          <div className="menu-grid mt-2 ml-3 pl-3 border-l" style={{ borderColor: "var(--shell-border)" }}>
            {item.children!.filter(allowed).map(renderCard)}
          </div>
        )}
      </div>
    );
  };

  const sections = visibleItems.reduce<{ title: string; items: NavItem[] }[]>((list, item) => {
    const title = sectionOf(item);
    const last = list[list.length - 1];
    if (last?.title === title) last.items.push(item);
    else list.push({ title, items: [item] });
    return list;
  }, []);

  // ── Desktop sidebar width ───────────────────────────────────────────────────
  const desktopWidth = collapsed ? "4.5rem" : "16rem";

  return (
    <>
      {/* ── Mobile backdrop — closes sidebar when tapped ──────────────────── */}
      <div
        className={`
          fixed inset-0 z-30 lg:hidden transition-opacity duration-300
          ${mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}
        `}
        style={{
          backgroundColor: "rgba(0,0,0,0.45)",
          backdropFilter: "blur(2px)",
        }}
        onClick={onMobileClose}
        aria-hidden="true"
      />

      {/* ── Mobile menu ──────────────────────────────────────────────────── */}
      <div
        data-mobile-menu
        className={`shell lg:hidden fixed inset-x-0 top-16 z-40 overflow-y-auto overscroll-contain rounded-b-2xl px-4 py-4 sm:px-6
          transition-all duration-200 ${mobileOpen ? "opacity-100 translate-y-0 visible" : "opacity-0 -translate-y-3 invisible"}`}
        style={{ maxHeight: "calc(100dvh - 4rem)", borderBottom: "4px solid var(--accent-color)" }}
      >
        {user && (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold" style={{ color: "var(--shell-strong)" }}>{user.name}</p>
              <p className="text-xs capitalize" style={{ color: "var(--shell-muted)" }}>{user.role}</p>
            </div>
            <button type="button" onClick={() => { logout(); onMobileClose(); }} className="shell-btn px-3"
              style={{ border: "1px solid var(--shell-border)" }}>
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        )}

        {sections.map((section) => (
          <section key={section.title} className="mt-4">
            <p className="mb-2 text-xs font-semibold" style={{ color: "var(--shell-muted)" }}>{section.title}</p>
            <div className="menu-grid">{section.items.map(renderCard)}</div>
          </section>
        ))}
      </div>

      {/* ── Desktop sidebar ──────────────────────────────────────────────── */}
      <aside
        data-sidebar
        className="shell hidden lg:flex flex-col sticky top-16 h-[calc(100vh-4rem)] flex-shrink-0 transition-[width] duration-300"
        style={{ width: desktopWidth, borderRight: "1px solid var(--shell-border)" }}
      >
        <style>{`
          .shell, .shell * { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.18) transparent; }
          .menu-grid { display: grid; gap: 0.5rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .menu-card { display: flex; align-items: center; gap: 0.75rem; min-height: 3.5rem; padding: 0.5rem 0.75rem;
            border-radius: 0.875rem; border: 1px solid var(--shell-border); background: var(--shell-hover);
            color: var(--shell-strong); font-size: 0.875rem; font-weight: 600; }
          .menu-card[data-active='true'] { border-color: var(--accent-color); background: color-mix(in srgb, var(--accent-color) 35%, transparent); }
          .menu-icon { display: inline-flex; flex-shrink: 0; align-items: center; justify-content: center; width: 2.25rem; height: 2.25rem;
            border-radius: 0.625rem; background: color-mix(in srgb, var(--accent-color) 30%, transparent);
            color: color-mix(in srgb, var(--accent-color) 35%, #ffffff); }
        `}</style>

        {/* Collapse toggle — desktop only */}
        <div
          className="flex items-center justify-end px-3 py-2 border-b flex-shrink-0"
          style={{ borderColor: "var(--shell-border)" }}
        >
          <button
            onClick={() => onCollapsedChange(!collapsed)}
            className="shell-btn"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* User pill */}
        {!collapsed && user && (
          <div
            className="mx-3 mt-3 mb-1 p-3 rounded-2xl flex items-center gap-3 flex-shrink-0"
            style={{ backgroundColor: "var(--shell-hover)" }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
              style={{ backgroundColor: "var(--accent-color)" }}
            >
              {user.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="font-semibold text-sm truncate"
                style={{ color: "var(--shell-strong)" }}
              >
                {user.name}
              </p>
              <div className="flex items-center gap-1 flex-wrap">
                <p
                  className="text-xs capitalize"
                  style={{ color: "var(--shell-muted)" }}
                >
                  {user.role}
                </p>
                {(user as any).analystBadge && (
                  <span
                    className="text-[9px] font-black px-1.5 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  >
                    ANALYST
                  </span>
                )}
                {/* ── NEW: transcription badge pill ── */}
                {(user as any).transcriptionBadge && (
                  <span
                    className="text-[9px] font-black px-1.5 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: "#059669" }}
                  >
                    TRANSCRIPTION
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Collapsed avatar (desktop only) */}
        {collapsed && user && (
          <div className="hidden lg:flex justify-center mt-3 mb-1 flex-shrink-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: "var(--accent-color)" }}
              title={user.name}
            >
              {user.name?.[0]?.toUpperCase() ?? "?"}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
          {buildNav()}
        </nav>

        {/* Logout */}
        <div
          className="px-3 py-3 border-t flex-shrink-0"
          style={{ borderColor: "var(--shell-border)" }}
        >
          <button
            onClick={() => {
              logout();
              onMobileClose();
            }}
            className="nav-link"
            title={collapsed ? "Sign out" : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};