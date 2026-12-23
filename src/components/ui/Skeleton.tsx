export function CardSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-surface p-5" role="status" aria-label="Loading document">
      <div className="skeleton h-6 w-2/3" />
      <div className="skeleton h-3 w-1/2" />
      <div className="skeleton h-3" />
      <div className="skeleton h-9" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-6" aria-busy="true">
      <div className="flex items-center justify-between">
        <div className="skeleton h-12 w-1/3" />
        <div className="skeleton h-10 w-1/4" />
      </div>
      {[0, 1].map(section => (
        <div key={section}>
          <div className="skeleton mb-4 h-6 w-44" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <CardSkeleton /><CardSkeleton /><CardSkeleton />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PreviewSkeleton() {
  return (
    <div role="status" aria-label="Rendering document" className="mx-auto aspect-[210/297] w-full max-w-[595px] space-y-6 bg-white p-[8%] shadow-xl">
      <div className="skeleton h-6 w-1/2" />
      <div className="skeleton h-3 w-2/3" />
      {[0, 1, 2].map(section => (
        <div key={section} className="space-y-3 pt-4">
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton h-3" />
          <div className="skeleton h-3" />
          <div className="skeleton h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}
