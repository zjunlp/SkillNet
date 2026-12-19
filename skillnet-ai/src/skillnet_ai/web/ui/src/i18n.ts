import React, { useSyncExternalStore } from 'react'
import zh from './locale/zh.json'
import en from './locale/en.json'
import { englishText } from './localize.js'
import { FEATURES } from './features'

type Language = 'zh' | 'en'
export type LanguagePreference = 'auto' | Language
type Locale = {
  getSnapshot: () => { active: string }
  subscribe: (listener: () => void) => () => void
  register?: (
    namespace: string,
    dictionaries: Record<Language, Record<string, string>>,
  ) => (() => void) | void
}
const source = (zh as { ui?: Record<string, string> }).ui || {}
const english = (en as { ui?: Record<string, string> }).ui || {}
const meta = { zh: { ...zh.meta, ...source }, en: { ...en.meta, ...english } }
let language: Language = 'zh'
let host: Language = 'zh'
let preference: LanguagePreference = 'auto'
let restored = false
const listeners = new Set<() => void>()
const active = () => language
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useHostLocale() {
  return useSyncExternalStore(subscribe, active, active)
}

const selected = () => preference
export function useLanguagePreference() {
  return useSyncExternalStore(subscribe, selected, selected)
}

function syncLanguage(mode: LanguagePreference) {
  const next = mode === 'auto' ? host : mode
  if (preference === mode && next === language) return
  preference = mode
  language = next
  for (const notify of listeners) notify()
}

// A late startup response must not overwrite a choice made in Settings.
export function restoreLanguagePreference(mode: unknown) {
  if (restored) return
  restored = true
  syncLanguage(mode === 'zh' || mode === 'en' ? mode : 'auto')
}

export function chooseLanguage(mode: LanguagePreference) {
  try {
    localStorage.setItem('skillnet-web-language', mode)
  } catch {}
  syncLanguage(mode)
}

export function followHostLocale(locale?: Locale) {
  if (!FEATURES.i18nFollowHost || !locale?.getSnapshot || !locale.subscribe) return
  const dispose = locale.register?.('skillnet', meta)
  const sync = () => {
    host = /^en(?:[-_]|$)/i.test(locale.getSnapshot().active || '') ? 'en' : 'zh'
    syncLanguage(preference)
  }
  const unsubscribe = locale.subscribe(sync)
  sync()
  return () => {
    unsubscribe()
    if (typeof dispose === 'function') dispose()
  }
}

export function translateUI(text: string): string {
  return language === 'en' && FEATURES.i18nFollowHost ? englishText(text) : text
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
// values, route payloads and explicitly marked source content keep their text.
export function skillnetElement(type: any, properties: any, ...children: any[]) {
  if (language !== 'en' || !FEATURES.i18nFollowHost || properties?.translate === 'no') {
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
