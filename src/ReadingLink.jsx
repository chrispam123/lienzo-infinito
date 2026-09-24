const READING_LABEL = 'LECTURA'

export default function ReadingLink({ link }) {
  if (!link?.href) {
    return (
      <span className="media-reading media-reading-static">
        {READING_LABEL}
      </span>
    )
  }

  function handlePointerEnter(event) {
    event.stopPropagation()
    document.body.classList.add('cursor-hotspot-active')
  }

  function handlePointerLeave() {
    document.body.classList.remove('cursor-hotspot-active')
  }

  return (
    <a
      className="media-reading media-reading-link"
      href={link.href}
      target={link.target || '_blank'}
      rel="noreferrer noopener"
      onClick={(event) => event.stopPropagation()}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {READING_LABEL}
    </a>
  )
}
