interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export default function SectionHeader({ title, subtitle, className = "" }: SectionHeaderProps) {
  return (
    <div className={`mb-6 ${className}`}>
      <h2 className="text-xl font-bold tracking-tight text-white/92">{title}</h2>
      {subtitle && (
        <p className="mt-1 text-sm text-white/45">{subtitle}</p>
      )}
    </div>
  );
}
