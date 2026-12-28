import { Briefcase, Building2, ChartColumn, SquareKanban, UserRound } from 'lucide-react'
import { NavLink } from 'react-router'

const SECTIONS = [
  { to: '/', label: 'Dashboard', Icon: ChartColumn },
  { to: '/organizations', label: 'Organizations', Icon: Building2 },
  { to: '/contacts', label: 'Contacts', Icon: UserRound },
  { to: '/deals', label: 'Deals', Icon: Briefcase },
  { to: '/pipeline', label: 'Pipeline', Icon: SquareKanban },
]

export const Sidebar = () => (
  <aside>
    <div className="logo">Accountable</div>
    <nav aria-label="Main">
      {SECTIONS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'}>
          <Icon size={18} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
    <p className="tagline">Know what comes next.</p>
  </aside>
)
