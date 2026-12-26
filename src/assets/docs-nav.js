/* Highlights the current section in the Easy Sanity docs sidebar. */

const links = [...document.querySelectorAll('.es-nav-link')]
const sections = links.map((link) => document.getElementById(link.hash.slice(1)))

function update() {
  if (!window.pager) return
  // Each section starts on its own page: the last one started is current.
  const current = window.pager.current()
  const index = Math.max(0, sections.findLastIndex((section) => section && window.pager.pageOf(section) <= current))
  links.forEach((link, i) => {
    link.classList.toggle('is-active', i === index)
    if (i === index) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}

document.addEventListener('pagechange', update)
update()
