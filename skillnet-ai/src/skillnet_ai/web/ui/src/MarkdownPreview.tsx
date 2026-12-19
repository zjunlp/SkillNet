import React from 'react'
import type { ReactNode } from 'react'

function parseLink(text: string) {
  try {
    return new URL(text)
  } catch {
    return null
  }
}
function inline(text: string): ReactNode[] {
  const tokens = /(`([^`]+)`|\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g
  const nodes: ReactNode[] = []
  let end = 0
  for (const match of text.matchAll(tokens)) {
    const [token, , code, title, url, bold, emphasis] = match
    nodes.push(text.slice(end, match.index))
    const key = match.index
    if (code) nodes.push(<code key={key}>{code}</code>)
    else if (bold)
      nodes.push(
        <strong translate="no" key={key}>
          {bold}
        </strong>,
      )
    else if (emphasis)
      nodes.push(
        <em translate="no" key={key}>
          {emphasis}
        </em>,
      )
    else {
      const href = /^https?:\/\//i.test(url) ? parseLink(url) : null
      nodes.push(
        href && !href.username && !href.password ? (
          <a translate="no" key={key} href={href.href} target="_blank" rel="noreferrer">
            {title}
          </a>
        ) : (
          token
        ),
      )
    }
    end = key + token.length
  }
  nodes.push(text.slice(end))
  return nodes
}

const heading = /^(#{1,6})\s+(.+)$/
const bullet = /^\s*([-*+] |\d+[.)] )(.+)$/
const quote = /^>\s?/
const fence = /^`{3,}|^~{3,}/

export function MarkdownPreview({ source }: { source: string }) {
  let lines = source.replace(/^\ufeff/, '').split(/\r?\n/)
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1)
    if (end > 0) lines = lines.slice(end + 1)
  }
  const blocks: ReactNode[] = []
  for (let cursor = 0; cursor < lines.length;) {
    const key = cursor
    const line = lines[cursor++]
    if (!line.trim()) continue
    const marker = line.match(fence)?.[0]
    if (marker) {
      const code: string[] = []
      while (cursor < lines.length && !lines[cursor].startsWith(marker)) code.push(lines[cursor++])
      cursor++
      blocks.push(
        <pre key={key}>
          <code>{code.join('\n')}</code>
        </pre>,
      )
      continue
    }
    const title = line.match(heading)
    if (title) {
      const tag = `h${Math.min(6, title[1].length + 1)}`
      blocks.push(React.createElement(tag, { key }, ...inline(title[2])))
      continue
    }
    const item = line.match(bullet)
    if (item) {
      const ordered = /\d/.test(item[1])
      const items = [item[2]]
      while (cursor < lines.length) {
        const next = lines[cursor].match(bullet)
        if (!next || /\d/.test(next[1]) !== ordered) break
        items.push(next[2])
        cursor++
      }
      const list = items.map((value, index) => <li key={index}>{inline(value)}</li>)
      blocks.push(ordered ? <ol key={key}>{list}</ol> : <ul key={key}>{list}</ul>)
      continue
    }
    if (quote.test(line)) {
      const quotes = [line.replace(quote, '')]
      while (cursor < lines.length && quote.test(lines[cursor]))
        quotes.push(lines[cursor++].replace(quote, ''))
      blocks.push(<blockquote key={key}>{inline(quotes.join(' '))}</blockquote>)
      continue
    }
    const paragraph = [line]
    while (
      cursor < lines.length &&
      lines[cursor].trim() &&
      ![fence, heading, bullet, quote].some((pattern) => pattern.test(lines[cursor]))
    ) {
      paragraph.push(lines[cursor++])
    }
    blocks.push(<p key={key}>{inline(paragraph.join(' '))}</p>)
  }
  return <div className="dsh-markdown-preview">{blocks}</div>
}
