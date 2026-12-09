import { X } from 'lucide-react';
import { isValidElement, type ReactNode } from 'react';

export function Avatar({ name = '', size = 'md', color }: { name?: string; size?: 'sm' | 'md' | 'lg' | 'xl'; color?: string }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const sizes = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-12 w-12 text-sm', xl: 'h-20 w-20 text-2xl' };
  return (
    <div className={`grid shrink-0 place-items-center rounded-full font-bold text-white shadow-sm ${sizes[size]}`}
      style={{ background: color || 'linear-gradient(135deg,#6366f1,#4338ca)' }}>
      {initials || '?'}
    </div>
  );
}

const tones: Record<string, string> = {
  indigo: 'bg-brand-50 text-brand-700 ring-brand-100',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  red: 'bg-rose-50 text-rose-700 ring-rose-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  blue: 'bg-sky-50 text-sky-700 ring-sky-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  purple: 'bg-violet-50 text-violet-700 ring-violet-100',
};
export function Badge({ children, tone = 'slate', dot = false }: { children: ReactNode; tone?: keyof typeof tones; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${tones[tone] || tones.slate}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return <div className={`card ${className}`} onClick={onClick}>{children}</div>;
}

export function CardTitle({ title, subtitle, action, icon: Icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: any }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h3 className="flex items-center gap-2 font-display text-[15px] font-bold text-slate-900">{Icon && (isValidElement(Icon) ? Icon : <Icon size={16} className="text-brand-500" />)}{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'indigo' }: {
  icon: any; label: string; value: ReactNode; hint?: string; tone?: keyof typeof tones;
}) {
  const bg: Record<string, string> = {
    indigo: 'bg-brand-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-rose-50 text-rose-600', amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-sky-50 text-sky-600', purple: 'bg-violet-50 text-violet-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <Card className="p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        <div className={`grid h-11 w-11 place-items-center rounded-xl ${bg[tone] || bg.indigo}`}>
          <Icon size={20} strokeWidth={2} />
        </div>
      </div>
    </Card>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; icon?: any }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
      {tabs.map((t) => {
        const Icon = t.icon;
        return (
          <button key={t.id} onClick={() => onChange(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${value === t.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
            {Icon && <Icon size={16} />}{t.label}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`max-h-[90vh] w-full ${width} overflow-y-auto rounded-2xl bg-white shadow-2xl animate-fade-in`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: any; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-50 text-slate-400"><Icon size={24} /></div>
      <p className="mt-4 font-semibold text-slate-700">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-400">{text}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
        Chargement…
      </div>
    </div>
  );
}

export function Progress({ value, color = '#4f46e5', height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-slate-100" style={{ height }}>
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  );
}

export function gradeTone(v: number) {
  if (v >= 16) return 'green';
  if (v >= 14) return 'blue';
  if (v >= 10) return 'indigo';
  if (v >= 8) return 'amber';
  return 'red';
}

export function GradeChip({ value }: { value: number }) {
  const color = value >= 16 ? 'bg-emerald-50 text-emerald-700' : value >= 14 ? 'bg-sky-50 text-sky-700'
    : value >= 10 ? 'bg-brand-50 text-brand-700' : value >= 8 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700';
  return <span className={`inline-grid min-w-[44px] place-items-center rounded-lg px-2 py-1 text-sm font-bold ${color}`}>{Number(value).toFixed(value % 1 ? 1 : 0)}</span>;
}

export const attendanceMeta: Record<string, { label: string; tone: keyof typeof tones }> = {
  present: { label: 'Présent', tone: 'green' },
  absent: { label: 'Absent', tone: 'red' },
  late: { label: 'Retard', tone: 'amber' },
  excused: { label: 'Justifié', tone: 'blue' },
};

export const statusMeta: Record<string, { label: string; tone: keyof typeof tones }> = {
  todo: { label: 'À faire', tone: 'slate' },
  progress: { label: 'En cours', tone: 'blue' },
  done: { label: 'Terminé', tone: 'green' },
  pending: { label: 'En attente', tone: 'amber' },
  approved: { label: 'Approuvé', tone: 'green' },
  rejected: { label: 'Refusé', tone: 'red' },
  active: { label: 'Actif', tone: 'green' },
  planning: { label: 'Planifié', tone: 'indigo' },
};
