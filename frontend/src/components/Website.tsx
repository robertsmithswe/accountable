export function Website({ url }: { url: string | null }) {
  if (!url) return null
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`
  return (
    <a className="link" href={href} target="_blank" rel="noreferrer">
      {url.replace(/^https?:\/\//i, '')}
    </a>
  )
}
