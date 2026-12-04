import { tr } from '../shared/locale'
import MarkdownIt from 'markdown-it'
import katex from 'katex'
import { Fragment, useMemo, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { termById, sourceById, mediaUrl, mediaByFile } from './content'
import { GlassFigure } from './components/GlassFigure'
import { widgets } from './widgets'
import { appHref, isHashRouterMode } from './router-utils'

const mdi = new MarkdownIt({ html: true, linkify: false, typographer: false })
const mdSafe = new MarkdownIt({ html: false, linkify: false })
/** Рендер недоверенного текста (ответ модели): без HTML, метки [F1] превращаются в ссылки на фрагменты. */
export function renderSafe(text: string, frags: { id: string; title: string; path: string }[] = []) {
  return mdSafe.render(text).replace(/\[([FSML]\d+)\]/g, (m, id: string) => { const f = frags.find((x) => x.id === id); return f ? `<a class="cite frag" href="${esc(appHref(f.path))}" data-tip="${esc(f.title)}">${id}</a>` : m })
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const calloutTitle: Record<string, string> = {
  model: tr("Учебная модель и границы вывода"),
  decision: tr("К практике"),
  warn: tr("Внимание"),
  takeaways: tr("Запомнить главное"),
  tip: tr("На заметку технологу"),
}

export function shortAuthor(authors: string) {
  const first = authors.split(/[,(]/)[0].trim().split(' ')[0]
  return authors.includes(',') ? `${first}${tr(" и др.")}` : first
}

const renderHeadingInline = (s: string) =>
  s.replace(/\$([^$\n]+?)\$/g, (_m, expr: string) => {
    try { return katex.renderToString(expr, { displayMode: false, throwOnError: false, output: 'html' }) }
    catch { return esc(expr) }
  })

export function renderInlineMathHtml(s: string): string {
  const plain = s.replace(/\[\[([\w-]+)(?:\\?\|([^\]]+))?\]\]/g, (_m, id: string, label?: string) => label ?? termById(id)?.term ?? id)
  return renderHeadingInline(esc(plain))
}

/** Markdown с расширениями платформы -> HTML. Синтаксис описан в docs/AUTHORING.md. */
export function renderMd(src: string, citeNumbers?: Map<string, number>): string {
  const blocks: string[] = []
  // :::deep Заголовок ... :::   :::model ... :::
  src = src.replace(/^:::(\w+)[ \t]*(.*)\r?\n([\s\S]*?)\r?\n:::[ \t]*$/gm, (_m, kind: string, title: string, body: string) => {
    const inner = renderMd(body, citeNumbers)
    const head = renderHeadingInline(esc(title || (kind === 'deep' ? tr("Подробности") : calloutTitle[kind] || '')))
    const html = kind === 'deep'
      ? `<details class="deep"><summary><span class="deep-tag">${esc(tr('Глубже'))}</span>${head}</summary><div class="deep-body">${inner}</div></details>`
      : `<aside class="callout ${kind}"><div class="callout-h">${head}</div>${inner}</aside>`
    blocks.push(html)
    return `\n\n@@BLOCK${blocks.length - 1}@@\n\n`
  })
  src = src.replace(/^(#{2,4}) (.+?) \{#([\w-]+)\}[ \t]*$/gm, (_m, h: string, t: string, id: string) => `<h${h.length} id="${id}">${t}</h${h.length}>\n`)
  const maths: string[] = []
  const tex = (t: string, display: boolean) => {
    try { maths.push(katex.renderToString(t, { displayMode: display, throwOnError: false, output: 'html' })) }
    catch { maths.push(esc(t)) }
    return `@@MATH${maths.length - 1}@@`
  }
  src = src.replace(/\$\$([\s\S]+?)\$\$/g, (_m, t) => tex(t, true)).replace(/\$([^$\n]+?)\$/g, (_m, t) => tex(t, false))
  // термины
  src = src.replace(/(^|\| ?|\n)?\[\[([\w-]+)(?:\\?\|([^\]]+))?\]\]/g, (_m, pre: string | undefined, id: string, text?: string) => {
    const t = termById(id)
    if (!t) return `${pre ?? ''}<span class="broken">[[${id}]]</span>`
    const label = text ?? (pre !== undefined ? t.term : t.term.charAt(0).toLowerCase() + t.term.slice(1))
    return `${pre ?? ''}<a class="term" href="${esc(appHref(`/glossary/${id}`))}" data-tip="${esc(t.short)}">${label}</a>`
  })
  // ссылки на источники — тихие надстрочные номера [1], [2], совпадающие со списком «Источники этой темы»
  src = src.replace(/\[@([^\]]+)\]/g, (_m, list: string) => {
    const links = list.split(';').map((x) => x.trim().replace(/^@/, '')).map((id) => {
      const s = sourceById(id)
      if (!s) return `<span class="broken">[@${id}]</span>`
      const num = citeNumbers?.get(id)
      const tip = `${shortAuthor(s.authors)}, ${s.year.toString().slice(0, 4)} — ${s.title}`
      const label = num ? `[${num}]` : `${shortAuthor(s.authors)}, ${s.year.toString().slice(0, 4)}`
      return `<a class="cite ${num ? 'cite-sup' : ''}" href="${esc(appHref(`/sources/${id}`))}" data-tip="${esc(tip)}">${esc(label)}</a>`
    })
    return `<span class="cites">${links.join('')}</span>`
  })
  let html = mdi.render(src)
  if (!isHashRouterMode) {
    html = html.replace(/href="#\/([^"]+)"/g, 'href="/$1"')
  }
  html = html.replace(/<p><img src="media:([^"]+)" alt="([^"]*)"(?: title="([^"]*)")?[^>]*><\/p>/g, (_m, file: string, alt: string, cap?: string) => {
    const m = mediaByFile(file), url = mediaUrl(file)
    if (!url) return `<p class="broken">Нет файла content/media/${file}</p>`
    return `<figure class="fig"><img src="${url}" alt="${esc(m?.alt ?? alt)}" loading="lazy"><figcaption>${cap ?? alt}<span class="credit">${m ? `${esc(m.author)}. <a href="${esc(appHref('/about'))}">${esc(tr('Реестр изображений'))}</a>` : tr("Нет записи в реестре изображений")}</span></figcaption></figure>`
  })
  html = html.replace(/<td>([+−-]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?(?:\s*%)?)<\/td>/g, '<td class="number">$1</td>')
  html = html.replace(/<table>/g, '<div class="table-wrap" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>')
  html = html.replace(/(?:<p>)?@@BLOCK(\d+)@@(?:<\/p>)?/g, (_m, i) => blocks[+i])
  html = html.replace(/@@MATH(\d+)@@/g, (_m, i) => maths[+i])
  return html
}

/** Рендер текста с интерактивными вставками {{widget:имя}} и адаптивными Liquid Glass иллюстрациями ![...](media:...). */
export function Md({ text, className = 'prose' }: { text: string; className?: string }) {
  const nav = useNavigate()
  const blocks = useMemo(() => {
    const out: (
      | { kind: 'md'; text: string }
      | { kind: 'widget'; name: string }
      | { kind: 'figure'; file: string; alt: string; caption?: string }
    )[] = []
    const tokenRe = /^(?:\{\{widget:([\w-]+)\}\}|!\[([^\]]*)\]\(media:([^\s)"]+)(?:\s+"([^"]*)")?\))[ \t\r]*$/gm
    let last = 0
    let m: RegExpExecArray | null
    while ((m = tokenRe.exec(text)) !== null) {
      if (m.index > last) out.push({ kind: 'md', text: text.slice(last, m.index) })
      if (m[1]) {
        out.push({ kind: 'widget', name: m[1] })
      } else {
        out.push({ kind: 'figure', alt: m[2] ?? '', file: m[3], caption: m[4] })
      }
      last = m.index + m[0].length
    }
    if (last < text.length) out.push({ kind: 'md', text: text.slice(last) })
    return out
  }, [text])

  const citeNumbers = useMemo(() => {
    const ids = citedIds(text)
    return new Map(ids.map((id, idx) => [id, idx + 1]))
  }, [text])

  const onProseClick = (e: MouseEvent<HTMLDivElement>) => {
    if (isHashRouterMode || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as HTMLElement | null)?.closest?.('a') as HTMLAnchorElement | null
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return
    const rawHref = a.getAttribute('href')
    if (!rawHref) return
    if (rawHref.startsWith('#/')) {
      e.preventDefault()
      nav(rawHref.slice(1))
    } else if (rawHref.startsWith('/') && !rawHref.startsWith('//')) {
      e.preventDefault()
      nav(rawHref)
    }
  }

  return (
    <div className={className} onClick={onProseClick}>
      {blocks.map((b, i) => {
        if (b.kind === 'widget') {
          const W = widgets[b.name]
          return W ? <W key={i} /> : <p key={i} className="broken">{tr("Неизвестный виджет: ")}{b.name}</p>
        }
        if (b.kind === 'figure') {
          return <GlassFigure key={i} file={b.file} alt={b.alt} caption={b.caption} />
        }
        return <Fragment key={i}><div dangerouslySetInnerHTML={{ __html: renderMd(b.text, citeNumbers) }} /></Fragment>
      })}
    </div>
  )
}
export function MdInline({ text }: { text: string }) {
  return <div className="prose small" dangerouslySetInnerHTML={{ __html: renderMd(text) }} />
}
/** Какие источники упомянуты в тексте. */
export function citedIds(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/\[@([^\]]+)\]/g)) for (const x of m[1].split(';')) {
    const id = x.trim().replace(/^@/, '')
    if (!out.includes(id)) out.push(id)
  }
  return out
}
