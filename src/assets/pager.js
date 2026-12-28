/* ==================================================================
   Splits content that is taller than the screen into pages.
   ------------------------------------------------------------------
   The content sits in a fixed-height box with CSS columns, one column
   per page. Turning a page moves the box sideways by one column, so
   nothing on the site ever scrolls. Pages turn with the buttons, arrow
   keys, mouse wheel, or a swipe. Styles are in pager.css.
   ================================================================== */

const main = document.querySelector('.split-main, .es-content')
const sidebar = document.querySelector('.split-sidebar')
const narrow = window.matchMedia('(max-width: 1024px)')

if (main) initPager()

function initPager() {
  /* ---------- Structure ------------------------------------------- */

  let view
  let frame
  if (main.matches('.es-content')) {
    // The docs content is itself a grid item, so it gets a frame around it.
    frame = document.createElement('div')
    frame.className = 'docs-content-frame'
    main.replaceWith(frame)
    view = document.createElement('div')
    view.append(...main.childNodes)
  } else {
    frame = main
    view = document.createElement('div')
    view.append(...main.childNodes)
  }
  view.classList.add('pager-view')

  const bar = document.createElement('nav')
  bar.className = 'pager'
  bar.setAttribute('aria-label', 'Pages')
  const previous = Object.assign(document.createElement('button'), { type: 'button', textContent: 'prev' })
  const count = document.createElement('span')
  count.setAttribute('aria-live', 'polite')
  const next = Object.assign(document.createElement('button'), { type: 'button', textContent: 'next' })
  bar.append(previous, count, next)
  frame.append(view, bar)

  // Sidebar blocks that can move into the paged content when they don't fit.
  const movable = sidebar ? [...sidebar.children].filter((child) => !child.matches('.home-nav')) : []

  /* ---------- Paging ---------------------------------------------- */

  let page = 0
  let pages = 1
  let step = 1

  function goTo(target) {
    page = Math.min(pages - 1, Math.max(0, target))
    view.scrollLeft = page * step
    count.textContent = `${page + 1} / ${pages}`
    previous.disabled = page === 0
    next.disabled = page === pages - 1
    document.dispatchEvent(new CustomEvent('pagechange'))
  }

  function pageOf(element) {
    const box = element.getClientRects()[0]
    if (!box) return page
    return Math.floor((box.left - view.getBoundingClientRect().left + view.scrollLeft + 2) / step)
  }

  function measure() {
    view.style.width = ''
    const width = Math.floor(view.getBoundingClientRect().width)
    const gap = parseFloat(getComputedStyle(view).columnGap)
    view.style.width = `${width}px`
    view.style.columnWidth = `${width}px`
    view.style.setProperty('--page-height', `${view.clientHeight}px`)
    step = width + gap
    pages = Math.max(1, Math.round((view.scrollWidth + gap) / step))
  }

  function layout() {
    const progress = pages > 1 ? page / (pages - 1) : 0

    if (sidebar) {
      sidebar.append(...movable)
      const stay = [...movable]
      while (stay.length && (narrow.matches || sidebar.scrollHeight > sidebar.clientHeight + 1)) {
        view.prepend(stay.pop())
      }
    }

    // Try without the bar first: content that fits needs no controls.
    bar.hidden = true
    view.classList.remove('is-single')
    measure()
    if (pages > 1) {
      bar.hidden = false
      measure()
    } else {
      view.classList.add('is-single')
    }
    goTo(Math.round(progress * (pages - 1)))
  }

  /* ---------- Input ----------------------------------------------- */

  previous.addEventListener('click', () => goTo(page - 1))
  next.addEventListener('click', () => goTo(page + 1))

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return
    if (event.key === ' ' && event.target.closest('button, a')) return
    const target = {
      ArrowRight: page + 1,
      ArrowDown: page + 1,
      PageDown: page + 1,
      ' ': page + (event.shiftKey ? -1 : 1),
      ArrowLeft: page - 1,
      ArrowUp: page - 1,
      PageUp: page - 1,
      Home: 0,
      End: pages - 1,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    goTo(target)
  })

  // One page per wheel gesture. Trackpads keep sending events after the
  // fingers lift, so wait for a pause before turning again.
  let turnedAt = 0
  let wheelAt = 0
  document.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      const paused = event.timeStamp - wheelAt > 200
      wheelAt = event.timeStamp
      if (Math.abs(delta) < 4 || event.timeStamp - turnedAt < 250) return
      if (!paused && event.timeStamp - turnedAt < 900) return
      turnedAt = event.timeStamp
      goTo(page + Math.sign(delta))
    },
    { passive: true }
  )

  let touch = null
  document.addEventListener('touchstart', (event) => {
    touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null
  }, { passive: true })
  document.addEventListener('touchend', (event) => {
    if (!touch) return
    const dx = event.changedTouches[0].clientX - touch.x
    const dy = event.changedTouches[0].clientY - touch.y
    touch = null
    const travel = Math.abs(dx) > Math.abs(dy) ? dx : dy
    if (Math.abs(travel) > 45) goTo(page + (travel < 0 ? 1 : -1))
  }, { passive: true })

  /* ---------- Links, focus, and find-in-page ----------------------- */

  function goToHash() {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (target && view.contains(target)) goTo(pageOf(target))
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]')
    const target = link && document.getElementById(link.hash.slice(1))
    if (!target || !view.contains(target)) return
    event.preventDefault()
    history.pushState(null, '', link.hash)
    goTo(pageOf(target))
  })
  window.addEventListener('popstate', goToHash)

  // Tabbing to a link or finding text on another page makes the browser
  // move the box. Settle on the page it was heading for.
  view.addEventListener('scroll', () => {
    view.scrollTop = 0
    const target = Math.round(view.scrollLeft / step)
    if (target !== page || Math.abs(view.scrollLeft - target * step) > 1) goTo(target)
  })

  /* ---------- Start ------------------------------------------------ */

  window.addEventListener('resize', layout)
  document.addEventListener('contentchange', layout)
  view.addEventListener('load', layout, true)
  document.fonts.ready.then(() => {
    layout()
    goToHash()
  })
  layout()
  goToHash()

  window.pager = { pageOf, current: () => page }
}
