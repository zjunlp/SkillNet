import { useEffect, useMemo, useRef, useState } from 'react'
import { useActions, useLibraryBinding } from './Actions'
import type { ReactNode } from 'react'
import type { Dataset, Skill } from './data'
import type { LocalLibrary, LocalLibraryData } from './localLibrary'
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FolderOpen,
  GitBranch,
  RefreshCw,
  Search,
  Settings2,
  Unlink,
  Upload,
  X,
} from 'lucide-react'
import { relationLabel } from './data'
import { SkillInspector, RelationInspector, SourceDialog } from './Inspectors'
import { useWorkspace } from './useWorkspace'
import { GraphView } from './GraphView'
import { useFeatures } from './features'
import { upstreamGitHub } from './WorkbenchPolish'
import { firstConnectedSkill } from './selection'
import { Select } from './Select'
import { useHostLocale } from './i18n'

function compactNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(value)
}

export interface WorkbenchContext {
  library: LocalLibrary | undefined
  localData: LocalLibraryData | null
  dataset: Dataset
  selectedSkill: Skill | undefined
  selectSkill: (id: string) => void
  selectRelation: (id: string) => void
  showGraph: () => void
  locateSkills: (ids: string[]) => void
  refresh: () => void
}

export default function App({
  logoUrl = '/skillnet.png',
  headerActions,
  renderActions,
  renderOptions,
  renderLibraryManagement,
  renderListActions,
  renderGraphActions,
  renderGraphResult,
  renderSkillActions,
  renderSkillResult,
  emptyLibraryActions,
  renderEmptyGraphHint,
  compactControls = false,
}: {
  pickDirectory?: () => Promise<string | null>
  logoUrl?: string
  headerActions?: ReactNode
  renderActions?: (context: WorkbenchContext) => ReactNode
  renderOptions?: (context: WorkbenchContext) => ReactNode
  renderLibraryManagement?: (closeMenu: () => void, context: WorkbenchContext) => ReactNode
  renderListActions?: (context: WorkbenchContext) => ReactNode
  emptyLibraryActions?: ReactNode
  renderEmptyGraphHint?: (context: WorkbenchContext) => ReactNode
  renderGraphActions?: (context: WorkbenchContext) => ReactNode
  renderGraphResult?: (context: WorkbenchContext) => ReactNode
  renderSkillActions?: (context: WorkbenchContext) => ReactNode
  renderSkillResult?: (context: WorkbenchContext) => ReactNode
  compactControls?: boolean
}) {
  const {
    dataset,
    importedDatasets,
    localLibraries,
    localData,
    collection,
    selectedSkillId,
    setSelectedSkillId,
    error,
    setError,
    loading,
    restoring,
    openLocalLibrary,
    refreshLocalLibrary,
    connectLocalLibrary,

    createPersonalLibrary,
    updateIndex,
    forgetLocalLibrary,
    importFile,
    removeImport,
    changeLibrary,
  } = useWorkspace()
  const libraryMenu = useRef<HTMLDetailsElement>(null)
  const zh = useHostLocale() === 'zh'
  const [sourcePathInput, setSourcePathInput] = useState('')
  const [indexPathInput, setIndexPathInput] = useState('')
  const [selectedRelationId, setSelectedRelationId] = useState<string | null>(null)
  const [evidenceSource, setEvidenceSource] = useState<{
    skill: Skill
    line: number | null
  } | null>(null)
  const [query, setQuery] = useState('')
  const { workbenchPolish, graphComposeAndLocate } = useFeatures()
  const [depth, setDepth] = useState<1 | 2>(1)
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph')
  const [highlight, setHighlight] = useState<{ collection: string; ids: string[] } | null>(null)
  const located =
    graphComposeAndLocate && highlight?.collection === collection ? highlight.ids : undefined
  const [relationQuery, setRelationQuery] = useState('')
  const [relationType, setRelationType] = useState<'all' | 'compose_with' | 'similar_to'>('all')
  const fileInput = useRef<HTMLInputElement>(null)
  const skillList = useRef<HTMLDivElement>(null)
  const skipScrollSkillId = useRef<string | null>(null)
  const graphCanvas = useRef<HTMLDivElement>(null)
  const detailPanel = useRef<HTMLElement>(null)

  function closeLibraryMenu() {
    const menu = libraryMenu.current
    if (!menu) return
    menu.open = false
    menu.querySelector('summary')?.focus()
  }

  useEffect(() => {
    function closeOnOutsidePointer(event: PointerEvent) {
      const menu = libraryMenu.current
      const target = event.target
      if (!menu?.open || !(target instanceof Node) || menu.contains(target)) return
      if (target instanceof Element && target.closest('.sn-select-portal')) return
      menu.open = false
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer)
  }, [])

  useEffect(() => {
    if (libraryMenu.current) libraryMenu.current.open = false
    setSelectedRelationId(null)
    setQuery('')
    setRelationQuery('')
    setRelationType('all')
    setDepth(1)
    setSourcePathInput('')
    setIndexPathInput('')
  }, [dataset, collection])

  const addLocalLibrary = () => void connectLocalLibrary(sourcePathInput)
  const setLocalIndex = () => {
    if (!indexPathInput.trim()) {
      setError('请输入分析目录路径。')
      return
    }
    void updateIndex(indexPathInput.trim())
  }
  const useDefaultIndex = () => void updateIndex()
  const relationDataset = localData?.analysis || dataset
  const analyzedSkills = useMemo(
    () => new Map(localData?.analysis?.skills.map((skill) => [skill.id, skill])),
    [localData?.analysis],
  )
  const graphDataset = useMemo(
    () =>
      relationDataset.kind === 'snapshot' && relationType !== 'all'
        ? {
            ...relationDataset,
            relations: relationDataset.relations.filter(
              (relation) => relation.type === relationType,
            ),
          }
        : relationDataset,
    [relationDataset, relationType],
  )
  const relationRows = useMemo(() => {
    const needle = relationQuery.trim().toLocaleLowerCase()
    if (!needle) return graphDataset.relations
    const byId = new Map(relationDataset.skills.map((skill) => [skill.id, skill]))
    return graphDataset.relations.filter((relation) => {
      const source = byId.get(relation.source)
      const target = byId.get(relation.target)
      return [
        relation.source,
        relation.target,
        source?.name,
        target?.name,
        ...relation.contexts.flatMap((context) => [context.scenario, context.explanation]),
      ].some((value) => value?.toLocaleLowerCase().includes(needle))
    })
  }, [graphDataset, relationDataset.skills, relationQuery])
  const analysisCounts = useMemo(
    () => ({
      compose: relationDataset.relations.filter((relation) => relation.type === 'compose_with')
        .length,
      similar: relationDataset.relations.filter((relation) => relation.type === 'similar_to')
        .length,
    }),
    [relationDataset],
  )
  const selectedSkill = useMemo(
    () => dataset.skills.find((skill) => skill.id === selectedSkillId) ?? dataset.skills[0],
    [dataset, selectedSkillId],
  )
  const selectedRelation = useMemo(
    () => relationDataset.relations.find((relation) => relation.id === selectedRelationId) ?? null,
    [relationDataset, selectedRelationId],
  )
  const graphFocus = useMemo(() => {
    const selected = graphDataset.skills.find((skill) => skill.id === selectedSkillId)
    if (selected) return selected
    const fallback = firstConnectedSkill(graphDataset)
    return graphDataset.skills.find((skill) => skill.id === fallback)
  }, [graphDataset, selectedSkillId])
  const related = useMemo(
    () =>
      relationDataset.relations.filter(
        (relation) =>
          relation.source === selectedSkill?.id || relation.target === selectedSkill?.id,
      ),
    [relationDataset, selectedSkill],
  )
  const relationCounts = useMemo(() => {
    const counts = new Map<string, number>()
    relationDataset.relations.forEach((relation) => {
      counts.set(relation.source, (counts.get(relation.source) ?? 0) + 1)
      counts.set(relation.target, (counts.get(relation.target) ?? 0) + 1)
    })
    return counts
  }, [relationDataset])
  const filteredSkills = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return dataset.skills.filter(
      (skill) =>
        !needle ||
        `${skill.name} ${skill.description} ${skill.id}`.toLocaleLowerCase().includes(needle),
    )
  }, [dataset, query])
  const displayedSkills = filteredSkills.slice(0, 200)
  const skillNames = useMemo(
    () => new Map(relationDataset.skills.map((skill) => [skill.id, skill.name])),
    [relationDataset.skills],
  )
  const relationSkillName = (id: string) => skillNames.get(id) ?? id
  useEffect(() => {
    if (skipScrollSkillId.current === selectedSkillId) {
      skipScrollSkillId.current = null
      return
    }
    skipScrollSkillId.current = null
    const list = skillList.current
    if (!list) return
    const rows = Array.from(list.querySelectorAll<HTMLButtonElement>('.skill-row'))
    const row = rows.find((item) => item.dataset.skillId === selectedSkillId)
    if (!row) return
    const listRect = list.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    if (rowRect.top < listRect.top) {
      list.scrollTop += rowRect.top - listRect.top
    } else if (rowRect.bottom > listRect.bottom) {
      list.scrollTop += rowRect.bottom - listRect.bottom
    }
  }, [selectedSkillId, dataset])
  useEffect(() => {
    const canvas = graphCanvas.current
    if (!canvas) return
    const centerGraph = () => {
      canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2
    }
    centerGraph()
    const observer = new ResizeObserver(centerGraph)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [selectedSkillId, depth, dataset, viewMode, relationDataset.kind])

  const selectSkill = (id: string) => {
    if (!dataset.skills.some((skill) => skill.id === id)) {
      const saved = relationDataset.skills.find((skill) => skill.id === id)
      if (saved) setEvidenceSource({ skill: saved, line: null })
      return
    }
    setSelectedSkillId(id)
    setSelectedRelationId(null)
  }
  const selectRelation = (id: string) => {
    setSelectedRelationId(id)
  }
  const focusEvidence = (skillId: string, line: number) => {
    const saved = relationDataset.skills.find((skill) => skill.id === skillId)
    if (saved) setEvidenceSource({ skill: saved, line })
  }
  const emptyLocalLibrary =
    collection.startsWith('local:') && localData?.source.skills.length === 0 && !localData.analysis
  const showWorkbench = !restoring && collection !== 'personal' && !emptyLocalLibrary
  const currentLibrary = localLibraries.find((item) => item.id === collection)
  const analysisLibrary = currentLibrary ? currentLibrary : undefined
  const workbenchContext: WorkbenchContext = {
    library: currentLibrary,
    localData,
    dataset,
    selectedSkill,
    selectSkill,
    selectRelation,
    showGraph: () => {
      setViewMode('graph')
      requestAnimationFrame(() => graphCanvas.current?.scrollIntoView({ block: 'nearest' }))
    },
    locateSkills: (ids) => {
      const visibleIds = [...new Set(ids)].filter((id) =>
        dataset.skills.some((skill) => skill.id === id),
      )
      if (!graphComposeAndLocate || !visibleIds.length) return
      setHighlight({ collection, ids: visibleIds })
      setViewMode('graph')
      selectSkill(visibleIds[0])
    },
    refresh: () => {
      if (currentLibrary) refreshLocalLibrary(currentLibrary)
    },
  }
  useLibraryBinding(workbenchContext)
  const actions = useActions()
  const visibleGraph = located?.length
    ? {
        ...graphDataset,
        skills: [
          ...new Map([
            ...graphDataset.skills.map((skill) => [skill.id, skill] as const),
            ...dataset.skills
              .filter((skill) => located.includes(skill.id))
              .map((skill) => [skill.id, skill] as const),
          ]).values(),
        ],
      }
    : graphDataset

  return (
    <div className={`app-shell${compactControls ? ' compact-workbench' : ''}`}>
      <header className="site-header">
        <div className="site-header-inner">
          <a href="https://skillnet.openkg.cn/" className="brand" aria-label="SkillNet 官网">
            <img src={logoUrl} alt="SkillNet" />
          </a>
          <div className="header-spacer" />
          {headerActions}
          {!workbenchPolish && (
            <a className="header-link" href={upstreamGitHub} target="_blank" rel="noreferrer">
              GitHub <ArrowRight size={14} />
            </a>
          )}
        </div>
      </header>

      <main>
        <fieldset
          className={`dataset-controls${compactControls && currentLibrary ? ' dsh-connected-controls' : ''}`}
          disabled={loading || restoring}
        >
          <section className="dataset-bar" aria-label="当前数据源">
            <label className="collection-control">
              技能库{' '}
              <Select
                value={collection}
                aria-label="技能库"
                searchPlaceholder={
                  compactControls && localLibraries.length > 5 ? '搜索技能库' : undefined
                }
                disabled={loading || restoring}
                onValueChange={changeLibrary}
              >
                {collection === 'personal' && <option value="personal">选择技能目录</option>}
                {importedDatasets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.dataset.title}
                  </option>
                ))}
                {localLibraries.map((item) => (
                  <option key={item.id} value={item.id} disabled={Boolean(item.issue)}>
                    {item.issue ? item.name + ' — ' + item.issue : item.name}
                  </option>
                ))}
              </Select>
            </label>
            <details
              className="local-library-menu"
              ref={libraryMenu}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && event.currentTarget.open && !event.defaultPrevented) {
                  event.preventDefault()
                  event.stopPropagation()
                  closeLibraryMenu()
                }
              }}
            >
              <summary>{compactControls ? '管理' : '目录管理'}</summary>
              <div className="library-menu-panel">
                <div className="library-menu-heading">
                  <strong>管理技能库</strong>
                  <button
                    type="button"
                    className="library-menu-close"
                    aria-label="关闭技能库管理"
                    title="关闭技能库管理"
                    onClick={closeLibraryMenu}
                  >
                    <X size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>
                {currentLibrary && (
                  <div className="library-menu-location">
                    <div className="library-menu-location-header">
                      <span>存储位置</span>
                      <button
                        type="button"
                        className="library-menu-refresh"
                        aria-label="刷新技能库"
                        onClick={() => void openLocalLibrary(currentLibrary)}
                      >
                        <RefreshCw size={14} aria-hidden="true" />
                        刷新
                      </button>
                    </div>
                    <code>{currentLibrary.sourcePath}</code>
                  </div>
                )}
                <div className="library-menu-group">
                  {collection === 'personal' && (
                    <button type="button" onClick={() => void createPersonalLibrary()}>
                      <FolderOpen size={16} aria-hidden="true" />
                      {zh ? '打开或创建 ~/.skillnet/skills' : 'Open or create ~/.skillnet/skills'}
                    </button>
                  )}
                  <details className="library-menu-disclosure">
                    <summary>
                      <FolderOpen size={16} aria-hidden="true" />
                      连接已有目录
                      <ChevronDown size={14} aria-hidden="true" />
                    </summary>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (sourcePathInput.trim()) addLocalLibrary()
                      }}
                    >
                      <label>
                        技能目录路径
                        <input
                          value={sourcePathInput}
                          onChange={(event) => setSourcePathInput(event.target.value)}
                          placeholder="技能目录的绝对路径"
                        />
                      </label>
                      <button type="submit" disabled={!sourcePathInput.trim()}>
                        连接技能库
                      </button>
                    </form>
                  </details>
                </div>
                {(analysisLibrary || importedDatasets.length > 0) && (
                  <div className="library-menu-group">
                    {importedDatasets.length > 0 && (
                      <label>
                        已导入图谱
                        <Select
                          aria-label="已导入图谱"
                          value={collection.startsWith('imported:') ? collection : ''}
                          onValueChange={changeLibrary}
                        >
                          {importedDatasets.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.dataset.title}
                            </option>
                          ))}
                        </Select>
                      </label>
                    )}
                    {compactControls && collection.startsWith('imported:') && (
                      <button
                        className="library-menu-disconnect"
                        type="button"
                        onClick={() => void removeImport()}
                      >
                        移除快照
                      </button>
                    )}
                    {analysisLibrary && (
                      <details className="library-menu-disclosure">
                        <summary>
                          <Settings2 size={16} aria-hidden="true" />
                          分析目录
                          <ChevronDown size={14} aria-hidden="true" />
                        </summary>
                        <form
                          onSubmit={(event) => {
                            event.preventDefault()
                            setLocalIndex()
                          }}
                        >
                          {analysisLibrary.indexPath && (
                            <div className="library-menu-location">
                              <span>当前分析目录</span>
                              <code>{analysisLibrary.indexPath}</code>
                            </div>
                          )}
                          <label>
                            自定义分析目录
                            <input
                              value={indexPathInput}
                              onChange={(event) => setIndexPathInput(event.target.value)}
                              placeholder="分析目录的绝对路径"
                            />
                          </label>
                          <div className="library-menu-form-actions">
                            <button type="submit" disabled={!indexPathInput.trim()}>
                              连接分析目录
                            </button>
                            {analysisLibrary.indexPath && (
                              <button type="button" onClick={useDefaultIndex}>
                                使用默认分析目录
                              </button>
                            )}
                          </div>
                        </form>
                      </details>
                    )}
                  </div>
                )}
                {renderLibraryManagement && (
                  <div className="library-menu-group">
                    {renderLibraryManagement(closeLibraryMenu, workbenchContext)}
                  </div>
                )}
                {currentLibrary && (
                  <div className="library-menu-group">
                    <button
                      type="button"
                      className="library-menu-disconnect"
                      onClick={() => void forgetLocalLibrary()}
                    >
                      <Unlink size={16} aria-hidden="true" />
                      断开技能库
                    </button>
                  </div>
                )}
              </div>
            </details>
            {renderOptions?.(workbenchContext)}
            <div className="dataset-actions">
              {currentLibrary && localData?.source.skills.length && !currentLibrary.indexPath ? (
                <button
                  type="button"
                  data-operation="analyze"
                  onClick={() => actions.open({ kind: 'analyze' })}
                >
                  {zh ? '分析技能库' : 'Analyze library'}
                </button>
              ) : null}
              {currentLibrary &&
                selectedSkill &&
                localData?.source.skills.some((s) => s.id === selectedSkill.id) && (
                  <button
                    type="button"
                    data-operation="evaluate"
                    onClick={() => actions.open({ kind: 'evaluate', skill: selectedSkill.id })}
                  >
                    {zh ? '评估技能' : 'Evaluate skill'}
                  </button>
                )}
              {currentLibrary && (
                <button type="button" onClick={() => void openLocalLibrary(currentLibrary)}>
                  <RefreshCw size={16} />
                  刷新技能库
                </button>
              )}
              <button
                type="button"
                className="primary-button"
                onClick={() => fileInput.current?.click()}
                disabled={loading || restoring}
              >
                <Upload size={16} /> {loading ? '加载中…' : '导入图谱'}
              </button>
              {!compactControls && collection.startsWith('imported:') && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => void removeImport()}
                  disabled={loading}
                >
                  移除快照
                </button>
              )}
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                className="visually-hidden"
                aria-label="选择 graph.json 图谱文件"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void importFile(file)
                }}
              />
            </div>
            {!compactControls && collection !== 'personal' && !emptyLocalLibrary && (
              <div className="dataset-summary" aria-label="数据概况">
                {dataset.kind === 'source' ? (
                  <span>
                    <strong>{compactNumber(dataset.skills.length)}</strong> 项技能
                  </span>
                ) : (
                  <>
                    <span>
                      <strong>{compactNumber(analysisCounts.compose)}</strong> 项可组合关系
                    </span>
                    <span>
                      <strong>{compactNumber(analysisCounts.similar)}</strong> 项相似关系
                    </span>
                  </>
                )}
              </div>
            )}
          </section>
        </fieldset>
        {localData?.analysis &&
          localData.changedSkills + localData.removedSkills + localData.addedSkills > 0 && (
            <div className="stale-banner" role="status">
              {zh
                ? '当前文件与快照有差异，关系依据来自保存的快照。'
                : 'Files have changed. Relation evidence points to the saved snapshot.'}{' '}
              (+{localData.addedSkills}, −{localData.removedSkills}, Δ{localData.changedSkills})
            </div>
          )}
        {renderActions?.(workbenchContext)}
        {localData?.analysisError && (
          <div className="stale-banner" role="status">
            无法加载分析结果： {localData.analysisError} 仍可浏览当前技能文件。
          </div>
        )}
        {localData && localData.warnings.length > 0 && (
          <details className="stale-banner">
            <summary>
              <ChevronRight
                size={14}
                strokeWidth={1.9}
                className="dsh-disclosure-chevron"
                aria-hidden="true"
              />
              <span>{localData.warnings.length} 个技能文件无法读取</span>
            </summary>
            {localData.warnings.map((warning, index) => (
              <p key={index}>{warning}</p>
            ))}
          </details>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <CircleHelp size={18} /> {error}
            <button type="button" onClick={() => setError(null)} aria-label="关闭错误提示">
              <X size={17} />
            </button>
          </div>
        )}

        {!restoring && collection === 'personal' && (
          <section className="onboarding" aria-label="选择技能目录">
            <div className="onboarding-intro">
              <h1>{localLibraries.length ? '请选择技能目录' : '尚未连接技能目录'}</h1>
              <p>
                {zh
                  ? '打开含有 SKILL.md 的本地技能目录，或直接导入已保存的 graph.json。'
                  : 'Connect a local skills folder containing SKILL.md files or import a saved graph.json.'}
              </p>
              <div className="web-start">
                <button
                  className="primary-button"
                  onClick={() => {
                    const menu = libraryMenu.current
                    if (!menu) return
                    menu.open = true
                    const group = menu.querySelector('details')
                    if (group) group.open = true
                    menu.querySelector('input')?.focus()
                  }}
                >
                  <FolderOpen size={16} />
                  {zh ? '连接目录' : 'Connect folder'}
                </button>
                <button className="web-alt" onClick={() => fileInput.current?.click()}>
                  <Upload size={16} />
                  {zh ? '导入图谱' : 'Import graph'}
                </button>
              </div>
            </div>
          </section>
        )}

        {!restoring && emptyLocalLibrary && (
          <fieldset className="dataset-controls" disabled={loading}>
            <section className="onboarding" aria-label="空技能库">
              <div className="onboarding-intro">
                <h1>技能库中暂无技能</h1>
                <p>
                  {zh
                    ? '将含有 SKILL.md 的技能子目录放入下方目录，然后刷新。'
                    : 'Add a subfolder containing SKILL.md to this folder, then refresh.'}
                </p>
              </div>
              <div className="onboarding-empty-path">
                <strong>技能目录</strong>
                <code>{currentLibrary?.sourcePath}</code>
              </div>
              <div className="onboarding-next">
                {emptyLibraryActions}
                <button
                  type="button"
                  className={emptyLibraryActions ? 'dsh-workbench-action' : 'primary-button'}
                  onClick={() => {
                    if (currentLibrary) void openLocalLibrary(currentLibrary)
                  }}
                  disabled={loading}
                >
                  刷新技能库
                </button>
              </div>
            </section>
          </fieldset>
        )}

        {showWorkbench && (
          <>
            <section className="workbench-heading">
              <h1>技能与关系</h1>
            </section>

            <section className="workspace" aria-label="技能与关系">
              <aside className="skill-panel">
                <div className="panel-title skill-panel-title">
                  <strong>技能列表</strong>
                  <span className="count-pill">{filteredSkills.length}</span>
                  {renderListActions?.(workbenchContext)}
                </div>
                <label className="search-box">
                  <Search size={17} />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="搜索名称或能力"
                    aria-label="搜索技能"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} aria-label="清空搜索">
                      <X size={14} />
                    </button>
                  )}
                </label>
                <div className="list-caption">
                  <span>
                    {query ? `${filteredSkills.length} 项匹配` : '全部技能'}
                    {filteredSkills.length > 200 && '（仅显示前 200 项，可搜索筛选）'}
                  </span>
                </div>
                <div className="skill-list" role="list" ref={skillList}>
                  {filteredSkills.length === 0 && (
                    <div className="no-results">
                      没有匹配的技能。
                      <button type="button" onClick={() => setQuery('')}>
                        清空搜索
                      </button>
                    </div>
                  )}
                  {displayedSkills.map((skill) => {
                    const active = skill.id === selectedSkill?.id
                    const count = relationCounts.get(skill.id) ?? 0
                    const analyzed = analyzedSkills.get(skill.id)
                    const status = localData?.analysis
                      ? !analyzed
                        ? '未分析'
                        : analyzed.source !== skill.source
                          ? '待更新'
                          : ''
                      : ''
                    return (
                      <button
                        type="button"
                        className={`skill-row ${active ? 'is-active' : ''}`}
                        key={skill.id}
                        data-skill-id={skill.id}
                        onClick={() => {
                          skipScrollSkillId.current = skill.id
                          selectSkill(skill.id)
                        }}
                        aria-current={active ? 'true' : undefined}
                        aria-label={`${skill.name}${status ? `，${status}` : relationDataset.kind === 'snapshot' ? `，${count} 条关系` : ''}`}
                        title={skill.name}
                      >
                        <span className="skill-row-name" translate="no">
                          {skill.name}
                        </span>
                        {status ? (
                          <span className="skill-row-count">{status}</span>
                        ) : (
                          relationDataset.kind === 'snapshot' && (
                            <span
                              className="skill-row-count"
                              aria-hidden="true"
                              title={`${count} 条关系`}
                            >
                              <GitBranch size={14} /> {count}
                            </span>
                          )
                        )}
                      </button>
                    )
                  })}
                </div>
              </aside>

              <div className="graph-panel">
                <div className="panel-title graph-panel-title">
                  <strong>关系视图</strong>
                  <div className="graph-panel-actions">
                    {renderGraphActions?.(workbenchContext)}
                    {relationDataset.kind === 'snapshot' && (
                      <div className="graph-view-controls">
                        <div className="graph-tools">
                          <button
                            type="button"
                            className={viewMode === 'graph' ? 'is-on' : ''}
                            onClick={() => setViewMode('graph')}
                            aria-pressed={viewMode === 'graph'}
                          >
                            关系图
                          </button>
                          <button
                            type="button"
                            className={viewMode === 'list' ? 'is-on' : ''}
                            onClick={() => setViewMode('list')}
                            aria-pressed={viewMode === 'list'}
                          >
                            列表
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                {renderGraphResult?.(workbenchContext)}
                {located && (
                  <div className="dsh-graph-located">
                    <span>正在显示匹配结果（{located.length} 项）</span>
                    <button type="button" onClick={() => setHighlight(null)}>
                      清除
                    </button>
                  </div>
                )}
                {relationDataset.kind === 'snapshot' && (
                  <div className="graph-subtitle">
                    {viewMode === 'list' && <span>{relationRows.length} 条关系</span>}
                    <label className="graph-relation-control">
                      关系类型{' '}
                      <Select
                        aria-label="关系类型"
                        compact
                        value={relationType}
                        onValueChange={(value) => {
                          setRelationType(value as 'all' | 'compose_with' | 'similar_to')
                          setSelectedRelationId(null)
                        }}
                      >
                        <option value="all">全部</option>
                        <option value="compose_with">可组合</option>
                        <option value="similar_to">相似</option>
                      </Select>
                    </label>
                    {viewMode === 'graph' && (
                      <>
                        <div className="graph-tools graph-depth-tools">
                          <button
                            type="button"
                            className={depth === 1 ? 'is-on' : ''}
                            onClick={() => setDepth(1)}
                            aria-pressed={depth === 1}
                          >
                            一跳
                          </button>
                          <button
                            type="button"
                            className={depth === 2 ? 'is-on' : ''}
                            onClick={() => setDepth(2)}
                            aria-pressed={depth === 2}
                          >
                            两跳
                          </button>
                        </div>
                        <span className="graph-limit">
                          {relationDataset.relations.length ? (
                            <>最多 {depth === 1 ? 10 : 16} 个相邻技能，全部关系见列表</>
                          ) : (
                            '暂无已识别关系'
                          )}
                        </span>
                      </>
                    )}
                  </div>
                )}
                {relationDataset.kind === 'source' && !located ? (
                  <div className="graph-empty">
                    <strong>
                      {localData?.analysisStatus === 'error' ? '分析结果不可用' : '尚未建图'}
                    </strong>
                    {(localData?.analysisStatus !== 'error' &&
                      renderEmptyGraphHint?.(workbenchContext)) || (
                      <span className="web-empty-graph">
                        {currentLibrary &&
                        !currentLibrary.indexPath &&
                        localData?.source.skills.length
                          ? zh
                            ? '点击“分析技能库”生成关系图，或导入已保存的 graph.json。'
                            : 'Choose Analyze library to build a graph or import a saved graph.json.'
                          : zh
                            ? '导入 graph.json，或在终端完成分析后刷新技能库。'
                            : 'Import graph.json or analyze in your terminal and refresh the library.'}
                        {currentLibrary && !currentLibrary.indexPath && (
                          <code translate="no">skillnet analyze "{currentLibrary.sourcePath}"</code>
                        )}
                      </span>
                    )}
                  </div>
                ) : viewMode === 'graph' ? (
                  <div className="graph-canvas" ref={graphCanvas}>
                    {(graphFocus || (located && selectedSkill)) && (
                      <GraphView
                        dataset={visibleGraph}
                        selectedSkillId={located?.[0] || graphFocus!.id}
                        selectedRelationId={selectedRelationId}
                        depth={depth === 2 ? 2 : 1}
                        highlighted={located}
                        onSelectSkill={selectSkill}
                        onSelectRelation={selectRelation}
                      />
                    )}
                  </div>
                ) : (
                  <div className="relation-list-view">
                    <label className="relation-search">
                      <Search size={16} />
                      <input
                        type="search"
                        value={relationQuery}
                        onChange={(event) => setRelationQuery(event.target.value)}
                        placeholder="搜索技能、场景或关系说明"
                        aria-label="搜索关系"
                      />
                    </label>
                    <div className="relation-list" role="list">
                      {relationRows.length === 0 ? (
                        <p className="relation-list-empty">没有匹配的关系。</p>
                      ) : (
                        relationRows.map((relation) => (
                          <button
                            type="button"
                            key={relation.id}
                            className={`relation-row ${selectedRelationId === relation.id ? 'is-active' : ''}`}
                            onClick={() => selectRelation(relation.id)}
                          >
                            <span className="relation-row-path">
                              <strong translate="no">{relationSkillName(relation.source)}</strong>
                              <span>{relation.type === 'similar_to' ? '↔' : '→'}</span>
                              <strong translate="no">{relationSkillName(relation.target)}</strong>
                            </span>
                            <span className="relation-row-detail">
                              <small className={`relation-badge ${relation.type}`}>
                                {relationLabel(relation.type)}
                              </small>
                              <span translate="no">
                                {relation.contexts[0]?.scenario ||
                                  relation.contexts[0]?.explanation}
                              </span>
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
                {relationDataset.kind === 'snapshot' && (
                  <div className="graph-footer">
                    <div className="legend">
                      <span>
                        <i className="legend-line compose" /> 可组合
                      </span>
                      <span>
                        <i className="legend-line similar" /> 相似
                      </span>
                    </div>
                    <span className="graph-desktop-help">
                      {viewMode === 'graph' ? '点击节点或连线查看详情' : '点击关系查看场景与证据'}
                    </span>
                    {compactControls ? (
                      <button
                        type="button"
                        className="text-button graph-details-jump"
                        onClick={() => {
                          detailPanel.current?.scrollIntoView({ block: 'start' })
                          detailPanel.current?.focus({ preventScroll: true })
                        }}
                      >
                        查看详情
                      </button>
                    ) : (
                      <span className="graph-mobile-help">
                        {viewMode === 'graph'
                          ? '选择节点查看技能，选择连线查看关系。'
                          : '点击关系查看场景与证据'}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <aside
                className="detail-panel"
                ref={detailPanel}
                tabIndex={-1}
                aria-label={selectedRelation ? '关系详情' : '技能详情'}
              >
                <div className="panel-title">
                  <strong>{selectedRelation ? '关系详情' : '技能详情'}</strong>
                </div>
                {selectedRelation ? (
                  <RelationInspector
                    relation={selectedRelation}
                    dataset={relationDataset}
                    onFocus={focusEvidence}
                    onSelectSkill={selectSkill}
                  />
                ) : (
                  selectedSkill && (
                    <SkillInspector
                      actions={renderSkillActions?.(workbenchContext)}
                      result={renderSkillResult?.(workbenchContext)}
                      skill={selectedSkill}
                      dataset={dataset}
                      related={related}
                      focusedLine={null}
                      profileStale={Boolean(
                        analyzedSkills.get(selectedSkill.id) &&
                        analyzedSkills.get(selectedSkill.id)?.source !== selectedSkill.source,
                      )}
                      onFocus={focusEvidence}
                      onSelectRelation={selectRelation}
                    />
                  )
                )}
              </aside>
            </section>
          </>
        )}
      </main>
      {evidenceSource && (
        <SourceDialog
          skill={evidenceSource.skill}
          focusedLine={evidenceSource.line}
          historical
          onClose={() => setEvidenceSource(null)}
        />
      )}
    </div>
  )
}
