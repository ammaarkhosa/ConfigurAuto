import { AnimatedNumber } from './AnimatedNumber'

/** @typedef {import('../data/carTypes.js').Car} Car */

/** @param {{ car: Car, effectiveSpecs: ReturnType<import('../utils/effectiveSpecs.js').getEffectiveSpecs> }} props */
export default function SpecSheet({ car, effectiveSpecs }) {
  const title = `${effectiveSpecs.year} ${car.make} ${car.model}`

  return (
    <div className="rounded border border-steel/40 bg-[#0f1014] p-4 text-sm">
      <header className="border-b-2 border-offwhite/90 pb-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Configuration sticker</p>
        <p className="text-xs text-steel">{title}</p>
        <p className="text-xs text-steel">Illustrative figures · unofficial configuration summary</p>
      </header>

      <div className="monroney-grid mt-4">
        <span className="monroney-dotted pb-1 text-steel">Engine</span>
        <span className="monroney-dotted pb-1 text-right text-offwhite">{effectiveSpecs.engineName}</span>
        <span className="monroney-dotted pb-1 text-steel">Transmission</span>
        <span className="monroney-dotted pb-1 text-right text-offwhite">
          {effectiveSpecs.transmissionName}
        </span>
        <span className="monroney-dotted pb-1 text-steel">Engine output</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          <AnimatedNumber value={effectiveSpecs.horsepower} /> hp
        </span>
        <span className="monroney-dotted pb-1 text-steel">Torque</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          {effectiveSpecs.torque}
        </span>
        <span className="monroney-dotted pb-1 text-steel">0–60 mph</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          <AnimatedNumber value={effectiveSpecs.zeroToSixty} format={(n) => n.toFixed(1)} /> s
        </span>
        <span className="monroney-dotted pb-1 text-steel">Top speed</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          {effectiveSpecs.topSpeed}
        </span>
        <span className="monroney-dotted pb-1 text-steel">Drivetrain</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          {effectiveSpecs.drivetrain}
        </span>
        <span className="monroney-dotted pb-1 text-steel">Model year</span>
        <span className="monroney-dotted pb-1 font-tabular text-right text-offwhite">
          {effectiveSpecs.year}
        </span>
      </div>

      <footer className="monroney-dotted mt-6 pt-3 text-[9px] leading-relaxed text-steel">
        EPA estimates and performance figures shown for comparison only. Not an offer.
        Dealer sets actual price. ConfigurAuto display — not an official Monroney label.
      </footer>
    </div>
  )
}
