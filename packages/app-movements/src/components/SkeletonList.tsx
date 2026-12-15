interface SkeletonListProps {
  rows?: number;
}

export function SkeletonList({ rows = 4 }: SkeletonListProps) {
  return (
    <div className="space-y-3" data-testid="skeleton-loader">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-200" />
      ))}
    </div>
  );
}
