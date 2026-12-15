export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-10 w-10 text-lg' : size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm';
  const text = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-base';
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`${box} grid place-items-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 font-bold text-white shadow-sm`}>c</span>
      <span className={`${text} font-semibold tracking-tight text-slate-900`}>cBrain</span>
    </span>
  );
}
