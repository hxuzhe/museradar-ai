// Old cached HTML still requests this module. Load only the local case.
const css = document.createElement('link')
css.rel='stylesheet'
css.href=new URL('./case.css?v=3',import.meta.url).href
document.head.append(css)
await import('./case.js?v=3')
