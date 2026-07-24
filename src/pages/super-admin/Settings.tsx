import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const KEY = 'platform-settings-v1';
type Settings = {
  platformName: string;
  supportEmail: string;
  defaultTaxRate: number;
  defaultCurrency: string;
  enableSignups: boolean;
  enableDemoLogin: boolean;
};
const defaults: Settings = {
  platformName: 'Salon Suite',
  supportEmail: 'support@example.com',
  defaultTaxRate: 18,
  defaultCurrency: 'INR',
  enableSignups: true,
  enableDemoLogin: true,
};

const SuperAdminSettings = () => {
  const { toast } = useToast();
  const [form, setForm] = useState<Settings>(defaults);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setForm({ ...defaults, ...JSON.parse(raw) });
    } catch { /* ignore */ }
  }, []);

  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(form));
    toast({ title: 'Saved', description: 'Platform preferences updated' });
  };

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold">Platform Settings</h1>
          <p className="text-muted-foreground">Global configuration and defaults</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Branding</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pn">Platform name</Label>
              <Input id="pn" value={form.platformName} onChange={(e) => set('platformName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="se">Support email</Label>
              <Input id="se" type="email" value={form.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Defaults</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tr">Default tax rate (%)</Label>
                <Input id="tr" type="number" min={0} max={100} value={form.defaultTaxRate}
                  onChange={(e) => set('defaultTaxRate', Number(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cur">Currency code</Label>
                <Input id="cur" value={form.defaultCurrency} onChange={(e) => set('defaultCurrency', e.target.value.toUpperCase())} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Access</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Public sign-ups</Label>
                <p className="text-sm text-muted-foreground">Allow new customers to sign up</p>
              </div>
              <Switch checked={form.enableSignups} onCheckedChange={(v) => set('enableSignups', v)} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Quick Demo login</Label>
                <p className="text-sm text-muted-foreground">Show the Quick Demo button on the auth screen</p>
              </div>
              <Switch checked={form.enableDemoLogin} onCheckedChange={(v) => set('enableDemoLogin', v)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Infrastructure</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Authentication policies, leaked-password protection and email templates are managed in the Backend panel.</p>
            <p>Database schema, RLS policies and storage buckets are managed in the Backend panel.</p>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={save}>Save changes</Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SuperAdminSettings;
