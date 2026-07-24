import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Building2, Users, TrendingUp, Calendar } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { format, subDays, startOfDay } from 'date-fns';

const SuperAdminAnalytics = () => {
  const [s, setS] = useState({ salons: 0, users: 0, appts: 0, revenue: 0 });
  const [trend, setTrend] = useState<{ date: string; appointments: number; revenue: number }[]>([]);
  const [topSalons, setTopSalons] = useState<{ name: string; revenue: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const trendStart = startOfDay(subDays(new Date(), 29));

      const [a, b, c, d, apptsTrend, paymentsTrend, allSalons, allPayments] = await Promise.all([
        supabase.from('salons').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('appointments').select('*', { count: 'exact', head: true }).gte('created_at', monthStart.toISOString()),
        supabase.from('payments').select('amount').eq('payment_status', 'completed').gte('created_at', monthStart.toISOString()),
        supabase.from('appointments').select('created_at').gte('created_at', trendStart.toISOString()),
        supabase.from('payments').select('amount, created_at').eq('payment_status', 'completed').gte('created_at', trendStart.toISOString()),
        supabase.from('salons').select('id, name'),
        supabase.from('payments').select('amount, salon_id').eq('payment_status', 'completed'),
      ]);

      setS({
        salons: a.count || 0,
        users: b.count || 0,
        appts: c.count || 0,
        revenue: (d.data || []).reduce((x: number, p: any) => x + Number(p.amount || 0), 0),
      });

      // build 30-day trend
      const days: { date: string; appointments: number; revenue: number }[] = [];
      for (let i = 29; i >= 0; i--) {
        const day = format(subDays(new Date(), i), 'yyyy-MM-dd');
        days.push({ date: format(subDays(new Date(), i), 'MMM d'), appointments: 0, revenue: 0 });
        void day;
      }
      (apptsTrend.data || []).forEach((r: any) => {
        const key = format(new Date(r.created_at), 'MMM d');
        const row = days.find((x) => x.date === key);
        if (row) row.appointments += 1;
      });
      (paymentsTrend.data || []).forEach((r: any) => {
        const key = format(new Date(r.created_at), 'MMM d');
        const row = days.find((x) => x.date === key);
        if (row) row.revenue += Number(r.amount || 0);
      });
      setTrend(days);

      // top salons by revenue
      const salonMap = new Map<string, string>();
      (allSalons.data || []).forEach((s: any) => salonMap.set(s.id, s.name));
      const revBySalon = new Map<string, number>();
      (allPayments.data || []).forEach((p: any) => {
        revBySalon.set(p.salon_id, (revBySalon.get(p.salon_id) || 0) + Number(p.amount || 0));
      });
      const top = Array.from(revBySalon.entries())
        .map(([id, revenue]) => ({ name: salonMap.get(id) || 'Unknown', revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8);
      setTopSalons(top);

      setLoading(false);
    })();
  }, []);

  const cards = [
    { l: 'Salons', v: s.salons, i: Building2 },
    { l: 'Users', v: s.users, i: Users },
    { l: 'Appointments (mo)', v: s.appts, i: Calendar },
    { l: 'Revenue (mo)', v: `₹${s.revenue.toLocaleString()}`, i: TrendingUp },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Platform-wide metrics — last 30 days</p>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {cards.map((c) => (
                <Card key={c.l}>
                  <CardContent className="p-6 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{c.l}</p>
                      <p className="text-2xl font-bold mt-1">{c.v}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-primary/10">
                      <c.i className="w-6 h-6 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Appointments & Revenue — 30 day trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={4} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line yAxisId="left" type="monotone" dataKey="appointments" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top salons by lifetime revenue</CardTitle>
              </CardHeader>
              <CardContent>
                {topSalons.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No revenue recorded yet</p>
                ) : (
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topSalons} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                        <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SuperAdminAnalytics;
