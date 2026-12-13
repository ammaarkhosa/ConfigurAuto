import { NavLink, Outlet } from 'react-router-dom'

const linkClass = ({ isActive }) =>
  [
    'accent-ring px-1 pb-0.5 text-sm font-medium transition-colors',
    isActive ? 'accent-text border-b-2 border-[var(--color-accent)]' : 'text-steel hover:text-offwhite',
  ].join(' ')

export default function App() {
  return (
    <div className="min-h-screen bg-graphite">
      <nav className="border-b border-steel/30">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4">
          <span className="text-sm font-bold tracking-tight">
            Configur<span className="accent-text">Auto</span>
          </span>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <NavLink to="/" end className={linkClass}>
              Garage
            </NavLink>
            <NavLink to="/catalogue" className={linkClass}>World catalogue</NavLink>
            <NavLink to="/drive" className={linkClass}>Test drive</NavLink>
            <NavLink to="/studio" className={linkClass}>Studio</NavLink>
            <NavLink to="/competition" className={linkClass}>Competition</NavLink>
            <NavLink to="/compare" className={linkClass}>
              Compare
            </NavLink>
          </div>
        </div>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
