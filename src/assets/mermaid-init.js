/* Loaded only on writeups that contain a ```mermaid block, so pages
   without diagrams never pay for the library. */

import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs'

const panel = getComputedStyle(document.documentElement)
const token = (name, fallback) => panel.getPropertyValue(name).trim() || fallback

mermaid.initialize({
  startOnLoad: true,
  securityLevel: 'strict',
  theme: 'base',
  fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
  themeVariables: {
    background: token('--panel', '#151a20'),
    primaryColor: token('--panel-hi', '#1b222a'),
    primaryTextColor: token('--text', '#e3e8ec'),
    primaryBorderColor: token('--line-hi', '#2f3a45'),
    secondaryColor: token('--panel', '#151a20'),
    tertiaryColor: token('--graphite', '#0e1216'),
    lineColor: token('--data', '#7fd1de'),
    textColor: token('--text', '#e3e8ec'),
    mainBkg: token('--panel-hi', '#1b222a'),
    nodeBorder: token('--line-hi', '#2f3a45'),
    clusterBkg: token('--graphite', '#0e1216'),
    clusterBorder: token('--line', '#222a33'),
    edgeLabelBackground: token('--panel', '#151a20'),
    fontSize: '13px',
  },
})
