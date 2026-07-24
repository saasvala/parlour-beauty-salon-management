import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, CheckCircle, XCircle, DollarSign, Users } from 'lucide-react';
import { format } from 'date-fns';

const ReceptionistSummary = () => {
  const { salon } = useAuth();
  const [data, setData] = useState({ total: 0, completed: 0, cancelled: 0, revenue: 0 });
  const [byStaff, setByStaff] = useState<{ name: string; count: number; revenue: number }[]>([]);
  const [byService, setByService] = useState<{ name: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!salon?.id) return;
      const today = format(new Date(), 'yyyy-MM-dd');
      const { data: appts } = await supabase
        .from('appointments')
        .select(
          'status, final_amount, staff:staff(full_name), appointment_services(service:services(name))'
        )
        .eq('salon_id', salon.id)
        .eq('appointment_date', today);
      const list = appts || [];

      setData({
        total: list.length,
        completed: list.filter((a: any) => a.status === 'completed').length,
        cancelled: list.filter((a: any) => a.status === 'cancelled').length,
        revenue: list
          .filter((a: any) => a.status === 'completed')
          .reduce((s: number, a: any) => s + Number(a.final_amount || 0), 0),
      });

      // by staff
      const staffMap = new Map<string, { count: number; revenue: number }>();
      list.forEach((a: any) => {
        const n = a.staff?.full_name || 'Unassigned';
        const cur = staffMap.get(n) || { count: 0, revenue: 0 };
        cur.count += 1;
        if (a.status === 'completed') cur.revenue += Number(a.final_amount || 0);
        staffMap.set(n, cur);
      });
      setByStaff(Array.from(staffMap.entries()).map(([name, v]) => ({ name, ...v })));

      // by service
      const svcMap = new Map<string, number>();
      list.forEach((a: any) => {
        (a.appointment_services || []).forEach((s: any) => {
          const n = s.service?.name;
          if (!n) return;
          svcMap.set(n, (svcMap.get(n) || 0) + 1);
        });
      });
      setByService(
        Array.from(svcMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
      );

      setLoading(false);
    };
    load();
  }, [salon?.id]);

  const cards = [
    { label: 'Total Appointments', value: data.total, icon: Calendar, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Completed', value: data.completed, icon: CheckCircle, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Cancelled', value: data.cancelled, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
    { label: 'Today Revenue', value: `₹${data.revenue.toLocaleString()}`, icon: DollarSign, color: 'text-accent', bg: 'bg-accent/10' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Daily Summary</h1>
          <p className="text-muted-foreground">{format(new Date(), 'EEEE, MMM d, yyyy')}</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {cards.map((c) => (
                <Card key={c.label}>
                  <CardContent className="p-6 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{c.label}</p>
                      <p className="text-2xl font-bold mt-1">{c.value}</p>
                    </div>
                    <div className={`p-3 rounded-xl ${c.bg}`}>
                      <c.icon className={`w-6 h-6 ${c.color}`} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> By staff</CardTitle></CardHeader>
                <CardContent>
                  {byStaff.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No appointments today</p>
                  ) : (
                    <div className="space-y-2">
                      {byStaff.map((s) => (
                        <div key={s.name} className="flex items-center justify-between text-sm">
                          <span className="font-medium">{s.name}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{s.count} appt</Badge>
                            <span className="text-muted-foreground w-24 text-right">₹{s.revenue.toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Top services</CardTitle></CardHeader>
                <CardContent>
                  {byService.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No services booked today</p>
                  ) : (
                    <div className="space-y-2">
                      {byService.map((s) => (
                        <div key={s.name} className="flex items-center justify-between text-sm">
                          <span className="font-medium">{s.name}</span>
                          <Badge variant="outline">{s.count}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReceptionistSummary;
