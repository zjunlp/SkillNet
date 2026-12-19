import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowDownRight, Check, Copy, FileText, Maximize2, X } from 'lucide-react'
import { relationLabel, sourceLines } from './data'
import type { Dataset, Evidence, Relation, Skill } from './data'
import { useLanguage } from './i18n'
import { ProfileScenarios } from './ProfileDetails'

function getProfileItems(
  profile: Record<string, unknown> | undefined,
  key: string,
): Array<{ text: string; lines: number[] }> {
  const entries = key === 'capability' ? [profile?.capability] : profile?.[key]
  if (!Array.isArray(entries)) return []
  return entries.flatMap((item) => {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('text' in item) ||
      typeof item.text !== 'string'
    )
      return []
    const evidence = 'evidence' in item && Array.isArray(item.evidence) ? item.evidence : []
    const lines = (evidence as unknown[]).flatMap((citation: unknown) =>
      typeof citation === 'object' &&
      citation !== null &&
      'line' in citation &&
      typeof citation.line === 'number'
        ? [citation.line]
        : [],
    )
    return [{ text: item.text, lines }]
  })
}

function SourceViewer({ skill, focusedLine }: { skill: Skill; focusedLine: number | null }) {
  const lines = useMemo(() => sourceLines(skill.source), [skill.source])
  const lineId = useId()
  useEffect(() => {
    if (focusedLine === null) return
    const timer = window.setTimeout(
      () =>
        document
          .getElementById(`${lineId}-source-line-${focusedLine}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      60,
    )
    return () => window.clearTimeout(timer)
  }, [skill.id, focusedLine, lineId])
  return (
    <div className="source-frame" tabIndex={0} aria-label={`${skill.name} 的 SKILL.md 源码`}>
      {lines.map((line, index) => (
        <div
          id={`${lineId}-source-line-${index + 1}`}
          key={`${skill.id}-${index}`}
          className={`source-line ${focusedLine === index + 1 ? 'is-highlighted' : ''}`}
        >
          <span className="source-number">{index + 1}</span>
          <span className="source-text" translate="no">
            {line || ' '}
          </span>
        </div>
      ))}
    </div>
  )
}

export function SourceDialog({
  skill,
  focusedLine,
  onClose,
  historical = false,
}: {
  skill: Skill
  focusedLine: number | null
  onClose: () => void
  historical?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => {
      if (element?.open) element.close()
    }
  }, [])
  return (
    <dialog className="source-dialog" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
      <header className="source-dialog-header">
        <div className="source-dialog-heading">
          <h2 id={titleId} translate="no">
            {skill.name}
          </h2>
          <span>
            {historical ? '分析时的 SKILL.md' : 'SKILL.md 源码'} /{' '}
            {sourceLines(skill.source).length} 行
          </span>
        </div>
        <button
          type="button"
          className="source-dialog-close"
          aria-label="关闭源码阅读窗口"
          title="关闭（Esc）"
          autoFocus
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
      </header>
      <SourceViewer skill={skill} focusedLine={focusedLine} />
    </dialog>
  )
}

function EvidenceLink({
  evidence,
  skillName,
  onFocus,
}: {
  evidence: Evidence
  skillName?: string
  onFocus: (skillId: string, line: number) => void
}) {
  const displaySkill = skillName ?? evidence.skillId.split('::').at(-1) ?? evidence.skillId
  return (
    <button
      type="button"
      className="evidence-link"
      title={`查看 ${displaySkill} 的源码第 ${evidence.line} 行`}
      aria-label={`查看 ${displaySkill} 的源码第 ${evidence.line} 行`}
      onClick={() => onFocus(evidence.skillId, evidence.line)}
    >
      L{evidence.line}
    </button>
  )
}

function EvidenceRow({
  role,
  ariaLabel,
  fallbackSkillName,
  evidences,
  byId,
  onFocus,
}: {
  role: string
  ariaLabel: string
  fallbackSkillName: string
  evidences: Evidence[]
  byId: Map<string, Skill>
  onFocus: (skillId: string, line: number) => void
}) {
  if (evidences.length === 0) return null
  const first = evidences[0]
  const skillName =
    byId.get(first.skillId)?.name ?? first.skillId.split('::').at(-1) ?? fallbackSkillName
  return (
    <div className="evidence-group" role="group" aria-label={ariaLabel}>
      <span className="evidence-group-label" title={`${role}：${skillName}`}>
        <span className="evidence-role">{role}</span>
        <span className="evidence-sep" aria-hidden="true" />
        <span className="evidence-skill" translate="no">
          {skillName}
        </span>
      </span>
      <span className="evidence-links">
        {evidences.map((evidence, evidenceIndex) => (
          <EvidenceLink
            key={`${evidence.skillId}-${evidence.line}-${evidenceIndex}`}
            evidence={evidence}
            skillName={byId.get(evidence.skillId)?.name ?? skillName}
            onFocus={onFocus}
          />
        ))}
      </span>
    </div>
  )
}

export function RelationInspector({
  relation,
  dataset,
  onFocus,
  onSelectSkill,
  onCompose,
}: {
  relation: Relation
  dataset: Dataset
  onFocus: (skillId: string, line: number) => void
  onSelectSkill: (id: string) => void
  onCompose?: () => void
}) {
  void onCompose
  const zh = useLanguage() === 'zh'
  const byId = new Map(dataset.skills.map((skill) => [skill.id, skill]))
  const sourceName = byId.get(relation.source)?.name ?? relation.source
  const targetName = byId.get(relation.target)?.name ?? relation.target
  return (
    <div className="inspector-content relation-inspector">
      <div className="relation-header-card">
        <div className="relation-path">
          <button
            type="button"
            className="relation-skill-chip"
            translate="no"
            title={sourceName}
            onClick={() => onSelectSkill(relation.source)}
          >
            {sourceName}
          </button>
          <span className="relation-path-arrow" aria-hidden="true">
            {relation.type === 'similar_to' ? '↔' : '→'}
          </span>
          <button
            type="button"
            className="relation-skill-chip"
            translate="no"
            title={targetName}
            onClick={() => onSelectSkill(relation.target)}
          >
            {targetName}
          </button>
        </div>
        <div className="relation-provenance">
          <span className={`relation-badge ${relation.type}`}>{relationLabel(relation.type)}</span>
          <span className="relation-source-note">
            {dataset.example
              ? zh
                ? '手工标注示例'
                : 'Hand-labeled example'
              : zh
                ? '保存的图谱'
                : 'Saved graph'}
          </span>
        </div>
      </div>
      {relation.contexts.map((context, index) => (
        <section className="inspector-section relation-scenario" key={index}>
          <div className="section-index">场景 {String(index + 1).padStart(2, '0')}</div>
          <h3 translate="no">{context.scenario}</h3>
          <p translate="no">{context.explanation}</p>
          {context.conditions.length > 0 && (
            <div className="condition-list">
              {context.conditions.map((condition, conditionIndex) => (
                <span key={conditionIndex} translate="no">
                  {condition}
                </span>
              ))}
            </div>
          )}
          {(context.sourceEvidence.length > 0 || context.targetEvidence.length > 0) && (
            <div className="relation-evidences">
              <EvidenceRow
                role="来源"
                ariaLabel="来源技能证据"
                fallbackSkillName={sourceName}
                evidences={context.sourceEvidence}
                byId={byId}
                onFocus={onFocus}
              />
              <EvidenceRow
                role="目标"
                ariaLabel="目标技能证据"
                fallbackSkillName={targetName}
                evidences={context.targetEvidence}
                byId={byId}
                onFocus={onFocus}
              />
            </div>
          )}
        </section>
      ))}
    </div>
  )
}

export function SkillInspector({
  skill,
  dataset,
  related,
  focusedLine,
  onFocus,
  onSelectRelation,
  profileStale = false,
}: {
  skill: Skill
  dataset: Dataset
  related: Relation[]
  focusedLine: number | null
  onFocus: (skillId: string, line: number) => void
  onSelectRelation: (id: string) => void
  profileStale?: boolean
}) {
  const [sourceOpen, setSourceOpen] = useState(false)
  const groups = [
    ['capability', '能力概述'],
    ['when_to_use', '适用场景'],
    ['inputs', '输入'],
    ['outputs', '输出'],
    ['constraints', '约束'],
    ['tools', '工具'],
  ] as const
  const byId = new Map(dataset.skills.map((item) => [item.id, item]))
  return (
    <div className="inspector-content">
      <div className="skill-detail-heading">
        <h2 className="skill-detail-name" translate="no">
          {skill.name}
        </h2>
      </div>
      <SkillPath key={skill.path || skill.id} path={skill.path || skill.id} />
      <div className="capability-card">
        <div className="field-label">描述</div>
        <p translate={skill.description ? 'no' : undefined}>
          {skill.description || '暂无描述。可查看 SKILL.md 了解技能用法。'}
        </p>
      </div>
      {skill.profile && (
        <h3 className="profile-source-label skill-section-label">
          技能画像{profileStale && <span className="profile-stale">待更新</span>}
        </h3>
      )}
      {skill.profile && (
        <div className="profile-groups">
          {groups.map(([key, title]) => {
            const items = getProfileItems(skill.profile, key)
            if (items.length === 0) return null
            return (
              <section className="profile-group" key={key}>
                <h4>{title}</h4>
                {items.map((item, index) => (
                  <div className="profile-item" key={index}>
                    <span translate="no">{item.text}</span>
                    {item.lines.map((line) => (
                      <button
                        key={line}
                        type="button"
                        title={`查看源码第 ${line} 行`}
                        onClick={() => onFocus(skill.id, line)}
                      >
                        L{line}
                      </button>
                    ))}
                  </div>
                ))}
              </section>
            )
          })}
          <ProfileScenarios
            scenarios={skill.profile.scenarios}
            onFocus={(line) => onFocus(skill.id, line)}
          />
        </div>
      )}
      <section className="inspector-section related-section">
        <div className="section-heading">
          <h3 className="skill-section-label">技能关系</h3>
          <span>{related.length}</span>
        </div>
        {related.length === 0 ? (
          <p className="muted">图谱尚未记录此技能的关系。</p>
        ) : (
          <div className="related-list">
            {related.map((relation) => {
              const otherId = relation.source === skill.id ? relation.target : relation.source
              const other = byId.get(otherId)
              return (
                <button
                  type="button"
                  key={relation.id}
                  onClick={() => onSelectRelation(relation.id)}
                >
                  <span className={`small-dot ${relation.type}`} />
                  <span>{other?.name ?? otherId}</span>
                  <small>{relationLabel(relation.type)}</small>
                  <ArrowDownRight size={14} />
                </button>
              )
            })}
          </div>
        )}
      </section>
      <section className="inspector-section source-section">
        <div className="section-heading">
          <div className="source-heading-title">
            <h3 className="skill-section-label">源码</h3>
            <button
              type="button"
              className="source-expand"
              aria-label="放大阅读 SKILL.md 源码"
              title="放大阅读"
              onClick={() => setSourceOpen(true)}
            >
              <Maximize2 size={16} />
            </button>
          </div>
          <span>{sourceLines(skill.source).length} 行</span>
        </div>
        <SourceViewer skill={skill} focusedLine={focusedLine} />
      </section>
      {sourceOpen && (
        <SourceDialog
          skill={skill}
          focusedLine={focusedLine}
          onClose={() => setSourceOpen(false)}
        />
      )}
    </div>
  )
}

function SkillPath({ path }: { path: string }) {
  const [status, setStatus] = useState('')
  const label = status || '复制路径'
  return (
    <div className="skill-path is-compact">
      <FileText size={14} aria-hidden="true" />
      <span translate="no" title={path}>
        {path.replaceAll('\\', '/').split('/').slice(-2).join('/')}
      </span>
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
      {status && (
        <span className="sn-sr-only" role="status">
          {status}
        </span>
      )}
    </div>
  )
}
