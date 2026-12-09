import { FormEvent, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { serviceRecommendationsResponseSchema, ServiceRecommendation, ServiceRecommendationsResponse } from '@/lib/serviceRecommendations';
import { LoaderCircle, Sparkles } from 'lucide-react';

interface ServiceRecommendationsDialogProps {
  salonId: string | null;
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

async function getFunctionErrorMessage(error: unknown): Promise<string> {
  if (typeof error === 'object' && error !== null && 'context' in error && error.context instanceof Response) {
    try {
      const payload: unknown = await error.context.clone().json();
      if (typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string') {
        return payload.error;
      }
    } catch {
      // Fall through to the friendly recovery message below.
    }
  }

  return 'Recommendations could not be generated right now. Your preferences are still here; please try again.';
}

function RecommendationItem({ recommendation }: { recommendation: ServiceRecommendation }) {
  return (
    <article className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="break-words font-medium">{recommendation.name}</h3>
          {recommendation.description && (
            <p className="break-words text-sm text-muted-foreground">{recommendation.description}</p>
          )}
        </div>
        <Badge variant="outline">{recommendation.kind === 'package' ? 'Package' : 'Service'}</Badge>
      </div>

      <p className="text-sm text-muted-foreground">{recommendation.rationale}</p>

      {recommendation.serviceNames.length > 0 && (
        <p className="break-words text-xs text-muted-foreground">
          Includes {recommendation.serviceNames.join(' · ')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-sm">
        <span className="font-semibold text-primary">{currencyFormatter.format(recommendation.price)}</span>
        {recommendation.durationMinutes !== null && (
          <span className="text-muted-foreground">{recommendation.durationMinutes} min</span>
        )}
      </div>
    </article>
  );
}

export function ServiceRecommendationsDialog({ salonId }: ServiceRecommendationsDialogProps) {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState('');
  const [budget, setBudget] = useState('');
  const [recommendations, setRecommendations] = useState<ServiceRecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const numericBudget = budget.trim() === '' ? null : Number(budget);
  const invalidBudget = numericBudget !== null && (!Number.isFinite(numericBudget) || numericBudget < 0 || numericBudget > 1_000_000);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!salonId || loading || preferences.trim().length < 5 || invalidBudget) return;

    setLoading(true);
    setErrorMessage(null);
    setRecommendations(null);

    try {
      const { data, error } = await supabase.functions.invoke<unknown>('service-recommendations', {
        body: {
          salonId,
          preferences: preferences.trim(),
          budget: numericBudget,
        },
      });

      if (error) {
        setErrorMessage(await getFunctionErrorMessage(error));
        return;
      }

      const parsed = serviceRecommendationsResponseSchema.safeParse(data);
      if (!parsed.success) {
        setErrorMessage('The recommendation service returned an unexpected result. Please try again.');
        return;
      }

      setRecommendations(parsed.data);
    } catch {
      setErrorMessage('Recommendations could not be generated right now. Your preferences are still here; please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePreferencesChange = (value: string) => {
    setPreferences(value);
    setRecommendations(null);
    setErrorMessage(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="gap-2" disabled={!salonId}>
          <Sparkles className="h-4 w-4" />
          Service recommendations
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Service recommendations</DialogTitle>
          <DialogDescription>
            Describe what the customer wants to find suitable services and packages from this salon.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="customer-service-preferences">Customer preferences</Label>
            <Textarea
              id="customer-service-preferences"
              value={preferences}
              onChange={(event) => handlePreferencesChange(event.target.value)}
              placeholder="For example: a low-maintenance style for fine, shoulder-length hair"
              maxLength={1200}
              minLength={5}
              required
              rows={4}
            />
            <p className="text-xs text-muted-foreground">{preferences.length}/1200 · Used for this request only; not saved.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-recommendation-budget">Maximum budget (optional)</Label>
            <Input
              id="service-recommendation-budget"
              type="number"
              min={0}
              max={1_000_000}
              step={100}
              inputMode="decimal"
              value={budget}
              onChange={(event) => {
                setBudget(event.target.value);
                setRecommendations(null);
                setErrorMessage(null);
              }}
              placeholder="₹"
              aria-invalid={invalidBudget}
            />
            {invalidBudget && <p className="text-sm text-destructive">Enter a budget from ₹0 to ₹10,00,000.</p>}
          </div>

          <Button
            type="submit"
            className="btn-gradient w-full"
            disabled={!salonId || loading || preferences.trim().length < 5 || invalidBudget}
          >
            {loading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {loading ? 'Finding suitable matches…' : 'Find recommendations'}
          </Button>
        </form>

        {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

        {recommendations && (
          <section aria-live="polite" className="space-y-3 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{recommendations.summary}</p>
            {recommendations.recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.recommendations.map((recommendation) => (
                  <RecommendationItem key={`${recommendation.kind}-${recommendation.id}`} recommendation={recommendation} />
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                No close matches found. Try adjusting the customer preferences or budget.
              </p>
            )}
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}