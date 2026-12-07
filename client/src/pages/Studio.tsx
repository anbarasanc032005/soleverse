import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import Sneaker3D, { DEFAULT_CONFIG, MATERIALS, SWATCHES, computeDesignPrice, type ViewPreset } from '@/components/Sneaker3D';
import { Button, SectionHeading } from '@/components/ui';
import { formatINR } from '@/lib/format';
import type { DesignConfig } from '@/lib/types';

const VIEW_TABS: { id: ViewPreset; label: string }[] = [
  { id: 'three-quarter', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
  { id: 'sole', label: 'Sole' },
];

export default function Studio() {
  const [config, setConfig] = useState<DesignConfig>(DEFAULT_CONFIG);
  const [view, setView] = useState<ViewPreset>('three-quarter');
  const price = useMemo(() => computeDesignPrice(config), [config]);

  const setField = (patch: Partial<DesignConfig>) => setConfig((c) => ({ ...c, ...patch }));

  return (
    <div className="container-x py-10">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </Link>
      <SectionHeading eyebrow="3D Sneaker Studio" title="Design your own pair" description="Pick colours and material. Rotate the model to inspect every angle." />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-3xl border border-line bg-white">
          <div className="h-[420px]">
            <Sneaker3D config={config} view={view} className="h-full w-full" />
          </div>
          <div className="flex flex-wrap gap-1.5 border-t border-line p-4">
            {VIEW_TABS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`rounded-full border px-3 py-1.5 font-grotesk text-[10px] uppercase tracking-[0.12em] ${
                  view === v.id ? 'border-ink bg-ink text-white' : 'border-line text-muted hover:text-ink'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <p className="label mb-2">Material</p>
            <div className="flex flex-wrap gap-2">
              {MATERIALS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setField({ material: m.id })}
                  className={`rounded-xl border px-3 py-2 text-[12.5px] ${
                    config.material === m.id ? 'border-ink bg-ink text-white' : 'border-line text-muted hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {(['bodyColor', 'laceColor', 'soleColor', 'logoColor', 'accentColor'] as const).map((field) => (
            <div key={field}>
              <p className="label mb-2">{field.replace('Color', ' colour')}</p>
              <div className="flex flex-wrap gap-2">
                {SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    onClick={() => setField({ [field]: s.hex } as Partial<DesignConfig>)}
                    aria-label={s.name}
                    title={s.name}
                    className={`h-8 w-8 rounded-full border-2 ${config[field] === s.hex ? 'border-ink' : 'border-line'}`}
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">Estimated price</p>
            <p className="mt-1 font-sora text-2xl font-semibold">{formatINR(price)}</p>
            <p className="mt-1 text-[11.5px] text-muted">Dispatched in 10-14 days · made to order</p>
            <Button className="mt-4 w-full py-3" variant="accent">
              <Sparkles className="h-4 w-4" /> Save design
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
