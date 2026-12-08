export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-[var(--radius-md)] border border-gold/30 bg-surface backdrop-blur-xl shadow-[0_10px_40px_-20px_rgba(43,30,22,0.35)] ${className}`}
    >
      {children}
    </div>
  );
}
