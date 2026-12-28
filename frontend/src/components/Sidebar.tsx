import { NavLink } from 'react-router'
import { ContactsIcon, DashboardIcon, DealsIcon, OrganizationsIcon, PipelineIcon } from './icons'

const SECTIONS = [
  { to: '/', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/organizations', label: 'Organizations', Icon: OrganizationsIcon },
  { to: '/contacts', label: 'Contacts', Icon: ContactsIcon },
  { to: '/deals', label: 'Deals', Icon: DealsIcon },
  { to: '/pipeline', label: 'Pipeline', Icon: PipelineIcon },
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
