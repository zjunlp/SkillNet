import { useState, useMemo, useRef } from 'react'
import { Download, FolderOpen } from 'lucide-react'
import { parseDocument } from 'yaml'
import { useActions } from './Actions'
import { MarkdownPreview } from './MarkdownPreview'

const sample = (zh: boolean) => `---
name: release-notes
description: ${zh ? '根据合并记录，为用户撰写版本更新说明。' : 'Write release notes for users from a list of merged changes.'}
---

# ${zh ? '撰写更新说明' : 'Write release notes'}

${zh ? '以提供的合并记录为依据，说明用户能看到的变化。' : 'Use the supplied merge history to describe changes users will notice.'}

## ${zh ? '步骤' : 'Steps'}

1. ${zh ? '按新增功能、问题修复和兼容性变化分组。' : 'Group features, fixes and compatibility changes.'}
2. ${zh ? '用一句话说明每项变化及其影响，保留对应链接。' : 'Explain the impact of each change in one sentence and keep its link.'}
3. ${zh ? '如果用户需要调整配置，单独列出操作步骤。' : 'List any configuration steps separately.'}
`

function inspect(text: string, zh: boolean) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
  if (!front)
    return zh
      ? '请用两行 --- 包裹 YAML 文件头。'
      : 'Wrap the YAML header between two lines containing ---.'
  if (front[1].length > 8192) return zh ? '文件头过长。' : 'Header too long.'
  try {
    const doc = parseDocument(front[1], { schema: 'core' })
    if (doc.errors.length) throw Error()
    const obj = doc.toJS({ maxAliasCount: 0 })
    if (
      typeof obj?.name !== 'string' ||
      obj.name.length > 64 ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(obj.name)
    )
      return zh
        ? '名称限 64 个字符，使用小写字母、数字和单连字符。'
        : 'Use lowercase letters, numbers and single hyphens in the name (up to 64 characters).'
    if (
      typeof obj.description !== 'string' ||
      !obj.description.trim() ||
      obj.description.length > 1024
    )
      return zh
        ? '请写一段不超过 1024 个字符的描述。'
        : 'Add a description of up to 1024 characters.'
  } catch {
    return zh ? '请检查文件头的 YAML 格式。' : 'Check the YAML syntax in the header.'
  }
  return text.slice(front[0].length).trim()
    ? ''
    : zh
      ? '请补充技能正文。'
      : 'Add instructions below the header.'
}

export function Author({ active, zh }: { active: boolean; zh: boolean }) {
  const actions = useActions()
  const key = 'skillnet-editor-draft'
  const [draft] = useState(() => {
    try {
      return sessionStorage.getItem(key)
    } catch {
      return null
    }
  })
  const [value, setValue] = useState(draft)
  const edited = value !== null
  const text = value ?? sample(zh)
  const [persisted, setPersisted] = useState(true)
  function setText(value: string) {
    setValue(value)
    try {
      sessionStorage.setItem(key, value)
      setPersisted(true)
    } catch {
      setPersisted(false)
    }
  }
  function edit(doc: string) {
    if (
      edited &&
      !window.confirm(
        zh
          ? '用生成的说明替换现有草稿？'
          : 'Replace your current draft with the generated instructions?',
      )
    )
      return
    setText(doc)
    setError('')
  }
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const issue = useMemo(() => inspect(text, zh), [text, zh])
  function download() {
    const href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = href
    link.download = 'SKILL.md'
    link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1500)
  }
  async function open(file?: File) {
    if (!file) return
    if (
      edited &&
      !window.confirm(
        zh ? '用选中的文件替换当前草稿？' : 'Replace this draft with the selected file?',
      )
    )
      return
    try {
      if (file.size > 131072) throw Error()
      setText((await file.text()).replace(/^\uFEFF/, ''))
      setError('')
    } catch {
      setError(zh ? '请选择 128 KB 以内的 Markdown 文件。' : 'Choose a Markdown file up to 128 KB.')
    }
  }
  return (
    <main className="dsh-page web-author" hidden={!active}>
      <div className="web-head">
        <h1>{zh ? '创建技能' : 'Create a skill'}</h1>
        <div className="dsh-row">
          <input
            ref={input}
            type="file"
            hidden
            accept=".md,text/markdown"
            onChange={(e) => {
              void open(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button onClick={() => actions.open({ kind: 'create', edit })}>
            {zh ? '模型生成' : 'Generate'}
          </button>
          <button disabled={!!issue} onClick={() => actions.open({ kind: 'validate', text })}>
            {zh ? '检查并保存' : 'Check and save'}
          </button>
          <button onClick={() => input.current?.click()}>
            <FolderOpen size={16} />
            {zh ? '打开文件' : 'Open file'}
          </button>
          <button className="primary-button" disabled={!!issue} onClick={download}>
            <Download size={16} />
            {zh ? '导出 SKILL.md' : 'Export SKILL.md'}
          </button>
        </div>
      </div>
      <p className="web-caption">
        {persisted
          ? zh
            ? '刷新后会恢复当前标签页的草稿。关闭标签页前请保存或导出。'
            : 'Drafts survive reloads in this tab. Save or export before closing it.'
          : zh
            ? '草稿无法暂存，请及时导出。'
            : 'Storage unavailable. Export before leaving.'}
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="web-split">
        <section className="dsh-card">
          <h2>SKILL.md</h2>
          <textarea
            translate="no"
            aria-label="SKILL.md"
            value={text}
            spellCheck="false"
            maxLength={131072}
            onChange={(e) => {
              setText(e.target.value)
              setError('')
            }}
          />
          <div className={issue ? 'web-alert' : 'web-valid'} role="status">
            {issue || (zh ? '文件头和正文格式检查通过。' : 'Header and body checks passed.')}
          </div>
        </section>
        <section className="dsh-card">
          <h2>{zh ? '正文预览' : 'Preview'}</h2>
          <MarkdownPreview source={text} />
        </section>
      </div>
    </main>
  )
}
