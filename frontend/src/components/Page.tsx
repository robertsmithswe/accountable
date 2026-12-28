import type { ReactNode } from 'react'

export function Page(props: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <title>{`${props.title} | Accountable`}</title>
      <header className="page-head">
        <div>
          <h1>{props.title}</h1>
          {props.subtitle && <div className="soft">{props.subtitle}</div>}
        </div>
        {props.actions && <div className="row">{props.actions}</div>}
      </header>
      {props.children}
    </>
  )
}
