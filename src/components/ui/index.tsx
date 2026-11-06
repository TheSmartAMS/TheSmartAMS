import { type ReactNode } from 'react';
import { Loader2, Info } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', loading, icon, children, className = '', ...props }: ButtonProps) {
  const variants: Record<Variant, string> = {
    primary: 'bg-royal-600 hover:bg-royal-700 text-white shadow-sm',
    secondary: 'bg-navy-800 hover:bg-navy-900 text-white shadow-sm',
    outline: 'border border-gray-300 hover:border-navy-300 text-navy-700 bg-white hover:bg-gray-50',
    ghost: 'text-navy-700 hover:bg-gray-100',
    gold: 'bg-gold-400 hover:bg-gold-500 text-navy-900 shadow-sm font-semibold',
    danger: 'bg-error-500 hover:bg-error-600 text-white shadow-sm',
  };
  const sizes: Record<Size, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Card({ children, className = '', hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${hover ? 'hover:shadow-md hover:border-gray-200 transition-all' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ children, variant = 'default', className = '' }: { children: ReactNode; variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'gold' | 'navy'; className?: string }) {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
    gold: 'bg-gold-100 text-gold-700',
    navy: 'bg-navy-100 text-navy-700',
  };
  return <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]} ${className}`}>{children}</span>;
}

export function StatCard({ icon, label, value, trend, color = 'royal', delay = 0 }: { icon: ReactNode; label: string; value: string | number; trend?: string; color?: string; delay?: number }) {
  const colorMap: Record<string, string> = {
    royal: 'bg-royal-50 text-royal-600',
    navy: 'bg-navy-100 text-navy-600',
    gold: 'bg-gold-50 text-gold-600',
    success: 'bg-green-50 text-green-600',
    warning: 'bg-amber-50 text-amber-600',
    error: 'bg-red-50 text-red-600',
  };
  return (
    <Card hover className="p-5 animate-fade-up" >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 font-medium">{label}</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 font-display">{value}</p>
          {trend && <p className="text-xs text-gray-400 mt-1">{trend}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colorMap[color] || colorMap.royal}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function Input({ label, error, className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-navy-700 mb-1.5">{label}</label>}
      <input
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-navy-900 placeholder:text-gray-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400 ${error ? 'border-red-300' : 'border-gray-200'}`}
        {...props}
      />
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export function Select({ label, children, className = '', ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-navy-700 mb-1.5">{label}</label>}
      <select
        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-navy-900 transition focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-navy-700 mb-1.5">{label}</label>}
      <textarea
        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-navy-900 placeholder:text-gray-400 transition focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400"
        {...props}
      />
    </div>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: ReactNode; title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 mb-4">{icon}</div>
      <h3 className="font-display font-bold text-navy-900 text-lg">{title}</h3>
      <p className="text-gray-500 text-sm mt-1 max-w-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <Loader2 className="w-8 h-8 text-royal-500 animate-spin" />
      <p className="text-gray-500 text-sm mt-3">{message}</p>
    </div>
  );
}

interface TableColumn<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T extends { [key: string]: any }>({ columns, data, onRowClick, emptyMessage = 'No data available' }: { columns: TableColumn<T>[]; data: T[]; onRowClick?: (row: T) => void; emptyMessage?: string }) {
  if (data.length === 0) {
    return <EmptyState icon={<Info className="w-6 h-6" />} title="No Results" message={emptyMessage} />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-left">
            {columns.map(c => (
              <th key={c.key} className={`px-4 py-3 font-semibold text-navy-600 text-xs uppercase tracking-wide ${c.className || ''}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={i}
              onClick={() => onRowClick?.(row)}
              className={`border-b border-gray-50 hover:bg-gray-50/50 transition ${onRowClick ? 'cursor-pointer' : ''}`}
            >
              {columns.map(c => (
                <td key={c.key} className={`px-4 py-3 text-navy-800 ${c.className || ''}`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProgressBar({ value, max = 100, color = 'royal', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.min(100, (value / max) * 100);
  const colors: Record<string, string> = {
    royal: 'bg-royal-500', navy: 'bg-navy-700', gold: 'bg-gold-400',
    success: 'bg-success-500', warning: 'bg-warning-500', error: 'bg-error-500',
  };
  return (
    <div>
      {label && <div className="flex justify-between text-xs mb-1"><span className="text-gray-500">{label}</span><span className="font-medium text-navy-700">{Math.round(pct)}%</span></div>}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${colors[color] || colors.royal}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Avatar({ name, color = '#3366ff', size = 'md' }: { name: string; color?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-20 h-20 text-2xl' };
  const init = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`${sizes[size]} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`} style={{ backgroundColor: color }}>
      {init}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-navy-900">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
