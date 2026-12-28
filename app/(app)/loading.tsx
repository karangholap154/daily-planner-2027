export default function AppLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading view"
      className="flex flex-col gap-[12px] min-[900px]:gap-[18px]"
    >
      {/* Compact header band skeleton */}
      <div className="flex flex-col gap-3 rounded-[24px] bg-card p-5 min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-between min-[900px]:px-[28px] min-[900px]:py-[24px]">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-44 animate-pulse rounded-[8px] bg-border" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded-[6px] bg-border" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-11 w-11 animate-pulse rounded-[12px] bg-border" />
          <div className="h-11 w-11 animate-pulse rounded-[12px] bg-border" />
          <div className="h-11 w-28 animate-pulse rounded-[12px] bg-border" />
        </div>
      </div>

      {/* Primary + rail skeleton matching design.md section 5.2 */}
      <div className="grid grid-cols-1 gap-[12px] min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:gap-[18px]">
        <section className="flex flex-col gap-3 rounded-[20px] bg-card p-[22px]">
          <div className="flex items-center justify-between">
            <div className="h-5 w-32 animate-pulse rounded-[6px] bg-border" />
            <div className="h-4 w-16 animate-pulse rounded-[6px] bg-border" />
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex h-11 items-center justify-between gap-4 border-t border-border pt-3"
            >
              <div className="h-4 w-2/3 animate-pulse rounded-[6px] bg-border" />
              <div className="h-4 w-16 animate-pulse rounded-[6px] bg-border" />
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3 rounded-[20px] bg-card p-[22px]">
          <div className="flex items-center justify-between">
            <div className="h-5 w-28 animate-pulse rounded-[6px] bg-border" />
            <div className="h-4 w-14 animate-pulse rounded-[6px] bg-border" />
          </div>
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="flex h-11 items-center justify-between gap-4 border-t border-border pt-3"
            >
              <div className="h-4 w-1/2 animate-pulse rounded-[6px] bg-border" />
              <div className="h-4 w-12 animate-pulse rounded-[6px] bg-border" />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
