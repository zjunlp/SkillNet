import React, { useSyncExternalStore } from 'react'
import english from './locale/en.json'

type Language = 'zh' | 'en'
let language: Language = navigator.language.startsWith('zh') ? 'zh' : 'en'
try {
  const saved = localStorage.getItem('skillnet-web-language')
  if (saved === 'zh' || saved === 'en') language = saved
} catch {}
const listeners = new Set<() => void>()
const active = () => language
function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, active, active)
}

export function chooseLanguage(next: Language) {
  try {
    localStorage.setItem('skillnet-web-language', next)
  } catch {}
  language = next
  for (const notify of listeners) notify()
}

// Only match phrases used in the browser. Preserve variable parts such as
// skill names, paths and source lines when translating a label.
const strings: Record<string, string> = english
const patterns = Object.entries(strings)
  .filter(([key]) => key.includes('{0}'))
  .map(([key, value]) => {
    const pieces = key.split(/\{\d+\}/)
    const numberOnly = /^\{0\} (行|条关系|项匹配|个技能)$/.test(key)
    const expression = pieces
      .map((part) => part.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&'))
      .join(numberOnly ? '([\\d,.]+)' : '(.*?)')
    return {
      regex: new RegExp('^' + expression + '$'),
      value,
      length: key.replace(/\{\d+\}/g, '').length,
    }
  })
  .sort((a, b) => b.length - a.length)

export function translateUI(text: string): string {
  if (language !== 'en' || !/[\u3400-\u9fff]/.test(text)) return text
  const key = text.trim()
  if (Object.hasOwn(strings, key)) return text.replace(key, () => strings[key])
  for (const { regex, value } of patterns) {
    const match = regex.exec(key)
    if (match)
      return text.replace(key, () =>
        value.replace(/\{(\d+)\}/g, (slot, n) => match[Number(n) + 1] ?? slot),
      )
  }
  return text.includes('\n') ? text.split('\n').map(translateUI).join('\n') : text
}

const labels = [
  'aria-label',
  'aria-description',
  'title',
  'placeholder',
  'label',
  'subtitle',
  'closeLabel',
  'heading',
  'searchPlaceholder',
]
const raw = new Set(['pre', 'code', 'script', 'style', 'textarea'])
// Translate visible copy at the existing React creation boundary. Data, editor
// values, and explicitly marked source content keep their text.
export function skillnetElement(type: any, properties: any, ...children: any[]) {
  if (language !== 'en' || properties?.translate === 'no') {
    return React.createElement(type, properties, ...children)
  }
  let props = properties
  for (const label of labels) {
    if (typeof props?.[label] !== 'string') continue
    const localized = translateUI(props[label])
    if (localized !== props[label]) props = { ...props, [label]: localized }
  }
  if (raw.has(type)) return React.createElement(type, props, ...children)
  const localized = []
  for (let index = 0; index < children.length;) {
    const start = index
    while (typeof children[index] === 'string' || typeof children[index] === 'number') index++
    if (index > start) {
      const parts = children.slice(start, index)
      const text = parts.join('')
      const result = translateUI(text)
      if (result === text)
        localized.push(
          ...parts.map((part) => (typeof part === 'string' ? translateUI(part) : part)),
        )
      else localized.push(result)
    } else {
      localized.push(children[index++])
    }
  }
  return React.createElement(type, props, ...localized)
}
