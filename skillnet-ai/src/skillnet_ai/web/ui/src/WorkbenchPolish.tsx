import { useState } from 'react'
import { Check, Copy, FileText } from 'lucide-react'
import { useFeatures } from './features'

const levels: Record<string, string> = { Good: '良好', Average: '一般', Poor: '较弱' }
export const upstreamGitHub = 'https://github.com/zjunlp/SkillNet'

export function EvaluationLevel({ value }: { value?: { level?: string } | string }) {
  const { workbenchPolish } = useFeatures()
  const level = typeof value === 'object' ? value?.level : value
  return (
    <span
      className={workbenchPolish ? 'dsh-evaluation-level' : undefined}
      data-level={workbenchPolish && level && levels[level] ? level : undefined}
    >
      {level ? levels[level] || level : ''}
    </span>
  )
}

export function SkillPath({ path }: { path: string }) {
  const { workbenchPolish } = useFeatures()
  const [status, setStatus] = useState('')
  const label = status || '复制路径'
  return (
    <div className={`skill-path${workbenchPolish ? ' is-compact' : ''}`}>
      <FileText size={14} aria-hidden="true" />
      <span translate="no" title={workbenchPolish ? path : undefined}>
        {path.replaceAll('\\', '/').split('/').slice(-2).join('/')}
      </span>
      {workbenchPolish && (
        <button
          type="button"
          title={label}
          aria-label={label}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(path)
              setStatus('已复制路径')
            } catch {
              setStatus('复制失败，请重试')
            }
          }}
        >
          {status === '已复制路径' ? <Check size={13} /> : <Copy size={13} />}
        </button>
      )}
      {workbenchPolish && status && (
        <span className="dsh-sr-only" role="status">
          {status}
        </span>
      )}
    </div>
  )
}
