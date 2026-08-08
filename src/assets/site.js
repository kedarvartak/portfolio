/* ==================================================================
   Context strip + scroll behaviour.
   ------------------------------------------------------------------
   The strip is a live map of the page's own context: one cell per
   section. Cells you have read compact and dim; the cell you are in
   burns amber. Clicking a cell jumps to that section.
   ================================================================== */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- Context strip --------------------------------------- */

function initContextStrip() {
  const cellHost = document.querySelector('[data-strip-cells]')
  const readout = document.querySelector('[data-strip-readout]')
  const nameLabel = document.querySelector('[data-strip-name]')
  if (!cellHost) return

  const sections = Array.from(document.querySelectorAll('[data-section]'))
  if (!sections.length) {
    cellHost.closest('.strip')?.remove()
    return
  }

  const cells = sections.map((section, index) => {
    const label = section.dataset.section
    const cell = document.createElement('button')
    cell.type = 'button'
    cell.className = 'strip-cell'
    cell.title = label
    cell.setAttribute('aria-label', `Jump to ${label}`)
    cell.addEventListener('click', () => {
      section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    })
    cellHost.appendChild(cell)
    return { cell, section, label, index }
  })

  // Percentage of the document actually consumed, not just scrolled past.
  const readProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight
    if (scrollable <= 0) return 1
    return Math.min(1, Math.max(0, window.scrollY / scrollable))
  }

  let frame = 0
  const update = () => {
    frame = 0
    const anchor = window.scrollY + window.innerHeight * 0.35

    // The current section is the last one whose top the anchor has crossed.
    let currentIndex = 0
    cells.forEach(({ section }, index) => {
      if (section.offsetTop <= anchor) currentIndex = index
    })

    cells.forEach(({ cell }, index) => {
      cell.classList.toggle('is-passed', index < currentIndex)
      cell.classList.toggle('is-current', index === currentIndex)
    })

    if (readout) readout.innerHTML = `ctx <b>${String(Math.round(readProgress() * 100)).padStart(2, '0')}%</b>`
    if (nameLabel) nameLabel.textContent = cells[currentIndex].label
  }

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }

  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  update()
}

/* ---------- Reveal on scroll ------------------------------------ */

function initReveal() {
  const targets = document.querySelectorAll('.reveal')
  if (!targets.length) return

  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'))
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        // Stagger siblings so a group lands as one gesture, not a scatter.
        const delay = Number(entry.target.dataset.revealDelay || 0)
        setTimeout(() => entry.target.classList.add('is-in'), delay)
        observer.unobserve(entry.target)
      })
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
  )

  targets.forEach((el, index) => {
    if (!el.dataset.revealDelay) {
      const siblingIndex = Array.from(el.parentElement?.children || []).indexOf(el)
      el.dataset.revealDelay = String(Math.min(siblingIndex, 5) * 60)
    }
    observer.observe(el)
    void index
  })
}

/* ---------- Writeup outline ------------------------------------- */

function initOutline() {
  const links = Array.from(document.querySelectorAll('.doc-outline a'))
  if (!links.length) return

  const headings = links
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean)

  let frame = 0
  const update = () => {
    frame = 0
    const anchor = window.scrollY + window.innerHeight * 0.3
    let currentIndex = 0
    headings.forEach((heading, index) => {
      if (heading.offsetTop <= anchor) currentIndex = index
    })
    links.forEach((link, index) => link.classList.toggle('is-current', index === currentIndex))
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update)
    },
    { passive: true }
  )
  update()
}

initContextStrip()
initReveal()
initOutline()
