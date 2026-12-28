import { Link } from 'react-router'
import { Icon, type IconName } from './Icon'

interface Props {
  icon: IconName
  title: string
  description: string
  action?: { to: string; label: string }
}

export function PageHeader({ icon, title, description, action }: Props) {
  return (
    <header className="page-hero">
      <div className="page-hero-title">
        <span className="page-hero-icon">
          <Icon name={icon} />
        </span>
        <div>
          <h1>{title}</h1>
          <p className="muted">{description}</p>
        </div>
      </div>
      {action && (
        <Link to={action.to} className="button button-primary">
          <Icon name="plus" />
          {action.label}
        </Link>
      )}
    </header>
  )
}
