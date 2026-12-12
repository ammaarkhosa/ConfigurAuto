import ComparePanel from '../components/ComparePanel'

export default function Compare() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-steel">Head to head</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Compare</h1>
        <p className="mt-2 max-w-lg text-sm text-steel">
          Compare base specifications for up to three vehicles. Highlights mark the lowest price, quickest acceleration and highest output or speed.
        </p>
      </header>
      <ComparePanel />
    </div>
  )
}
