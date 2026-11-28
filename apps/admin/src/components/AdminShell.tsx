'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Warehouse,
  Tag,
  ShoppingCart,
  Layout,
  LogOut,
  ShieldCheck,
  RotateCcw,
  MessageSquare,
  Users,
  Settings2,
  Menu,
  X,
} from 'lucide-react';
import { AvLogo, Badge } from '@av/ui';

const navGroups = [
  {
    title: 'Overview',
    items: [{ href: '/', label: 'Executive Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Commerce & Catalog',
    items: [
      { href: '/products', label: 'Products & SKUs', icon: Package },
      { href: '/categories', label: 'Categories & Attrs', icon: FolderTree },
      { href: '/inventory', label: 'Warehouse Inventory', icon: Warehouse },
      { href: '/promotions', label: 'Offers & Coupons', icon: Tag },
    ],
  },
  {
    title: 'Operations',
    items: [
      { href: '/orders', label: 'Orders & Fulfillment', icon: ShoppingCart },
      { href: '/returns', label: 'Returns & Refunds', icon: RotateCcw },
      { href: '/customers', label: 'Customers & CRM', icon: Users },
      { href: '/reviews', label: 'Reviews Moderation', icon: MessageSquare },
    ],
  },
  {
    title: 'Platform & Governance',
    items: [
      { href: '/cms', label: 'Homepage CMS', icon: Layout },
      { href: '/staff', label: 'Staff, RBAC & Audit', icon: ShieldCheck },
      { href: '/settings', label: 'Platform Settings', icon: Settings2 },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/login') return <>{children}</>;

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <AvLogo size="sm" theme="dark" subtitle="Control Center" />
        <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#0F0E0C] text-[#FAF8F4]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3">
        <button
          onClick={() => {
            localStorage.removeItem('av_admin_token');
            router.push('/login');
          }}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-white">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="p-1 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:text-xs sm:tracking-[0.16em]">
              AV Brothers Operations
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="success" dot>
              Healthy
            </Badge>
            <span className="hidden sm:inline-flex">
              <Badge variant="brand">INR · India</Badge>
            </span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
