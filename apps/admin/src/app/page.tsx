'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import { adminApi, formatINR } from '@/lib/api';
import {
  AreaTrendChart,
  Badge,
  DataTable,
  DataTableColumn,
  DonutChart,
  Skeleton,
} from '@av/ui';

interface RecentOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalPaise: number;
  createdAt: string;
  user?: { name: string; email: string | null };
}

interface DashboardData {
  totalRevenuePaise: number;
  averageOrderValuePaise: number;
  totalOrders: number;
  todayOrders: number;
  totalCustomers: number;
  lowStockCount: number;
  recentOrders: RecentOrder[];
}

const STATUS_BADGE: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'default'> = {
  DELIVERED: 'success',
  SHIPPED: 'info',
  CONFIRMED: 'info',
  PROCESSING: 'warning',
  PENDING: 'warning',
  CANCELLED: 'danger',
  RETURNED: 'danger',
};

export default function AdminDashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: DashboardData }>('/admin/analytics/dashboard');
      return res.data.data;
    },
    retry: false,
  });

  const revenueTrend = useMemo(() => {
    const orders = data?.recentOrders ?? [];
    if (!orders.length) {
      return [
        { label: 'Mon', value: 0, formattedValue: '₹0' },
        { label: 'Tue', value: 0, formattedValue: '₹0' },
        { label: 'Wed', value: 0, formattedValue: '₹0' },
        { label: 'Thu', value: 0, formattedValue: '₹0' },
        { label: 'Fri', value: 0, formattedValue: '₹0' },
        { label: 'Today', value: 0, formattedValue: '₹0' },
      ];
    }
    return [...orders]
      .reverse()
      .slice(-7)
      .map((o) => ({
        label: new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        value: Math.round(o.totalPaise / 100),
        formattedValue: formatINR(o.totalPaise),
      }));
  }, [data?.recentOrders]);

  const statusBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    (data?.recentOrders ?? []).forEach((o) => {
      counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    });
    const palette = ['#0F0E0C', '#C5A059', '#15803D', '#B45309', '#B91C1C', '#1D4ED8'];
    return Array.from(counts.entries()).map(([label, value], i) => ({
      label,
      value,
      color: palette[i % palette.length]!,
    }));
  }, [data?.recentOrders]);

  const orderColumns: DataTableColumn<RecentOrder>[] = [
    {
      key: 'orderNumber',
      header: 'Order #',
      sortable: true,
      sortValue: (r) => r.orderNumber,
      exportValue: (r) => r.orderNumber,
      render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.orderNumber}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      sortValue: (r) => r.user?.name || 'Guest',
      exportValue: (r) => r.user?.name || 'Guest',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.user?.name || 'Guest'}</p>
          {r.user?.email && <p className="text-xs text-slate-400">{r.user.email}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      exportValue: (r) => r.status,
      render: (r) => (
        <Badge variant={STATUS_BADGE[r.status] ?? 'default'} dot>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      sortable: true,
      sortValue: (r) => r.totalPaise,
      exportValue: (r) => (r.totalPaise / 100).toFixed(2),
      render: (r) => <span className="font-mono font-semibold">{formatINR(r.totalPaise)}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (r) => new Date(r.createdAt).getTime(),
      exportValue: (r) => new Date(r.createdAt).toISOString(),
      render: (r) => (
        <span className="text-xs text-slate-500">
          {new Date(r.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];

  if (isError) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Please <Link href="/login" className="font-semibold underline">sign in as Admin</Link> to view live analytics.
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatINR(data?.totalRevenuePaise ?? 0),
      icon: IndianRupee,
      hint: 'Gross settled & pending',
    },
    {
      label: 'Total Orders',
      value: String(data?.totalOrders ?? 0),
      icon: ShoppingBag,
      hint: `${data?.todayOrders ?? 0} placed today`,
    },
    {
      label: 'Avg Order Value',
      value: formatINR(data?.averageOrderValuePaise ?? 0),
      icon: TrendingUp,
      hint: 'Basket efficiency',
    },
    {
      label: 'Customers',
      value: String(data?.totalCustomers ?? 0),
      icon: Users,
      hint: 'Registered shoppers',
    },
    {
      label: 'Low Stock SKUs',
      value: String(data?.lowStockCount ?? 0),
      icon: AlertTriangle,
      hint: (data?.lowStockCount ?? 0) > 0 ? 'Restock recommended' : 'All SKUs healthy',
      alert: (data?.lowStockCount ?? 0) > 0,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C6B32]">
            AV Brothers · Enterprise Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Executive Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Orders <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F0E0C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Catalog &amp; SKUs <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full bg-slate-200/70" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className={`rounded-lg border bg-white p-5 shadow-xs ${
                  kpi.alert ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {kpi.label}
                  </p>
                  <Icon className={`h-4 w-4 ${kpi.alert ? 'text-amber-600' : 'text-slate-400'}`} />
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
                <p className="mt-1 text-[11px] text-slate-500">{kpi.hint}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Analytics Visualizations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Order Value Trend</h2>
              <p className="text-xs text-slate-500">Recent order revenue trajectory (INR)</p>
            </div>
            <Badge variant="brand">Live</Badge>
          </div>
          <AreaTrendChart data={revenueTrend} />
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Fulfillment Mix</h2>
            <p className="text-xs text-slate-500">Status distribution across recent orders</p>
          </div>
          {statusBreakdown.length > 0 ? (
            <DonutChart segments={statusBreakdown} />
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">No order status data yet.</p>
          )}
        </div>
      </div>

      {/* Enterprise Recent Orders Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Recent Orders</h2>
        <DataTable
          data={data?.recentOrders ?? []}
          columns={orderColumns}
          getRowId={(r) => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search by order #, customer, or status..."
          exportFilename="av-brothers-recent-orders"
          emptyText="No orders recorded yet."
        />
      </div>
    </div>
  );
}
