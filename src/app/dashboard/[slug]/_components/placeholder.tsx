export function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center gap-2 text-slate-900">
        <div className="h-6 w-1 rounded bg-violet-600" />
        <h1 className="text-2xl font-semibold">{title}</h1>
      </div>
      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          ∅
        </div>
        <p className="mt-3 text-sm text-slate-500">Coming soon</p>
      </div>
    </div>
  );
}
