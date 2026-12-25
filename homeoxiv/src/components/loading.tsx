const Bar = ({ className }: { className: string }) => <span className={`block rounded bg-sunk ${className}`} />;
/** Shapes where the content will be, so nothing jumps when it arrives. */
const Frame = ({ label, children }: { label: string; children: React.ReactNode }) => <div role="status" className="min-h-dvh animate-pulse"><span className="sr-only">{label}</span><div aria-hidden>{children}</div></div>;

export const CardShapes = ({ n = 6 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_5rem] gap-x-4 border-b border-rule py-3 sm:grid-cols-[minmax(0,1fr)_9.5rem] sm:gap-x-6">
  <div className="space-y-2.5 py-1"><Bar className="h-3.5 w-48 max-w-full" /><Bar className="h-5 w-11/12" /><Bar className="h-5 w-3/5" /><Bar className="h-3.5 w-full" /><Bar className="h-3.5 w-4/5" /></div><Bar className="aspect-4/3 w-full" />
</div>)}</>;

export const FeedLoading = ({ head = true }: { head?: boolean }) => <Frame label="Loading papers">
  {head ? <div className="flex items-center gap-4 pt-7 pb-6"><Bar className="size-14 shrink-0 rounded-full" /><div className="w-full space-y-2.5"><Bar className="h-7 w-72 max-w-full" /><Bar className="h-4 w-96 max-w-full" /></div></div> : <Bar className="mt-4 mb-3 h-6 w-96 max-w-full" />}
  <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10"><div><Bar className="my-2 h-7 w-80 max-w-full" /><CardShapes /></div><div className="hidden space-y-3 pt-4 lg:block">{Array.from({ length: 12 }, (_, i) => <Bar key={i} className="h-4 w-full" />)}</div></div>
</Frame>;

export const PaperLoading = () => <Frame label="Loading the paper">
  <div className="space-y-3 pt-8 pb-6"><Bar className="h-4 w-64 max-w-full" /><Bar className="h-9 w-4/5" /><Bar className="h-9 w-1/2" /><Bar className="h-4 w-2/3" /><div className="flex gap-2 pt-2"><Bar className="h-9 w-28 rounded-full" /><Bar className="h-9 w-20 rounded-full" /><Bar className="h-9 w-20 rounded-full" /></div></div>
  <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"><div className="h-[32rem] rounded-xl border border-rule bg-card" /><div className="space-y-3 lg:pt-5"><Bar className="h-6 w-40" />{Array.from({ length: 9 }, (_, i) => <Bar key={i} className="h-4 w-full" />)}</div></div>
</Frame>;

export const PdfLoading = () => <Frame label="Loading the PDF">
  <div className="space-y-2.5 py-5"><Bar className="h-4 w-40" /><Bar className="h-6 w-3/4" /><Bar className="h-4 w-1/2" /></div>
  <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8"><div className="aspect-[210/297] w-full rounded bg-card shadow-sm shadow-ink/20" /><div className="hidden space-y-3 lg:block">{Array.from({ length: 8 }, (_, i) => <Bar key={i} className="h-4 w-full" />)}</div></div>
</Frame>;
