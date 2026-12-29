export function FeedSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading class feed">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.035] p-5"
        >
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-slate-800" />
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-slate-800" />
              <div className="h-2 w-20 rounded bg-slate-900" />
            </div>
          </div>
          <div className="mt-5 space-y-2">
            <div className="h-3 w-full rounded bg-slate-800" />
            <div className="h-3 w-4/5 rounded bg-slate-800" />
            <div className="h-3 w-2/3 rounded bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  )
}
