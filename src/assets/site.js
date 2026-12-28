/* Theme toggle, hover chips, and Mermaid diagrams. */

const root = document.documentElement

/* ---------- Theme toggle ---------------------------------------- */

const toggle = document.querySelector('.theme-toggle-btn')

function labelToggle() {
  toggle.textContent = root.dataset.theme === 'light' ? 'dark' : 'light'
}

if (toggle) {
  labelToggle()
  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light'
    root.dataset.theme = next
    labelToggle()
    try {
      localStorage.setItem('portfolio-theme', next)
    } catch {
      /* Storage is blocked. The choice lasts for this page only. */
    }
    if (window.posthog?.__loaded) window.posthog.capture('theme_toggled', { theme: next })
  })
}

/* ---------- Hover chips: a label that follows the cursor --------- */

document.querySelectorAll('.cursor-chip').forEach((chip) => {
  const host = chip.parentElement

  const follow = (event) => {
    let x = event.clientX
    let y = event.clientY
    const rect = chip.getBoundingClientRect()
    if (x + rect.width + 20 > window.innerWidth) x -= rect.width + 20
    if (y + rect.height + 20 > window.innerHeight) y -= rect.height + 20
    chip.style.left = `${x}px`
    chip.style.top = `${y}px`
  }

  host.addEventListener('mouseenter', () => {
    chip.classList.add('cursor-chip-active')
    window.addEventListener('mousemove', follow)
  })
  host.addEventListener('mouseleave', () => {
    chip.classList.remove('cursor-chip-active')
    window.removeEventListener('mousemove', follow)
  })
})

/* ---------- Mermaid, loaded only on pages with a diagram --------- */

const diagrams = document.querySelectorAll('[data-mermaid]')

function loadMermaid() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js'
    script.onload = resolve
    script.onerror = () => reject(new Error('Failed to load Mermaid.'))
    document.head.appendChild(script)
  })
}

function showSource(shell) {
  const pre = document.createElement('pre')
  const code = document.createElement('code')
  pre.className = 'markdown-code-block'
  code.textContent = shell.dataset.mermaid
  pre.appendChild(code)
  shell.replaceWith(pre)
}

async function renderDiagrams() {
  try {
    await loadMermaid()
  } catch {
    diagrams.forEach(showSource)
    return
  }

  const isDark = root.dataset.theme === 'dark'
  window.mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      background: 'transparent',
      primaryColor: isDark ? '#18181b' : '#f4f4f5',
      primaryTextColor: isDark ? '#f4f4f5' : '#09090b',
      primaryBorderColor: isDark ? '#3f3f46' : '#27272a',
      lineColor: isDark ? '#a1a1aa' : '#52525b',
      secondaryColor: isDark ? '#09090b' : '#fafafa',
      tertiaryColor: isDark ? '#18181b' : '#ffffff',
      fontFamily: 'Victor Mono, monospace',
    },
  })

  for (const [index, shell] of [...diagrams].entries()) {
    try {
      const { svg } = await window.mermaid.render(`mermaid-${index}`, shell.dataset.mermaid)
      shell.innerHTML = svg
    } catch {
      showSource(shell)
    }
  }
  document.dispatchEvent(new CustomEvent('contentchange'))
}

if (diagrams.length) renderDiagrams()
