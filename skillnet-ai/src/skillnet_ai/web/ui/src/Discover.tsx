import { useEffect, useRef, useState } from 'react'
import { Search, SlidersHorizontal, Star, ExternalLink } from 'lucide-react'
import { catalogPage, categories, categoryLabel, starLabel } from './catalogPresentation'
import { useActions } from './Actions'
import { Select } from './Select'

type Skill = {
  skill_url: string | null
  skill_name: string
  skill_description: string | null
  repo_name: string | null
  stars: number
  category: string | null
}
type Result = { mode: string; page: number; total: number; limit: number; skills: Skill[] }
const defaults = {
  query: '',
  category: '',
  sort: 'relevance',
  stars: 0,
  searchMode: 'keyword',
  threshold: 0.7,
  moreFilters: false,
}
function github(source: string | null) {
  try {
    const u = new URL(source || '')
    if (
      u.origin === 'https://github.com' &&
      !u.username &&
      !u.password &&
      u.pathname.split('/').length >= 3
    )
      return u
  } catch {}
}

export function Discover({ active, zh }: { active: boolean; zh: boolean }) {
  const { open, caps } = useActions()
  const [allowHttp, consent] = useState(false)
  const http = caps?.transport === 'http'
  const allowed = caps?.transport === 'https' || (http && allowHttp)
  const [filters, setFilters] = useState(defaults)
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(0)
  const searchController = useRef<AbortController | null>(null)
  const { query, category, sort, stars, searchMode, threshold, moreFilters } = filters
  const hasQuery = Boolean(query.trim())
  const changeFilters = (patch: Partial<typeof defaults>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
    if ('moreFilters' in patch) return
    searchController.current?.abort()
    setStatus(0)
    setResult(undefined)
  }
  useEffect(() => () => searchController.current?.abort(), [])
  async function search(page = 1) {
    if (!hasQuery || busy || !allowed) return
    if (searchMode === 'vector' && result) {
      setResult({ ...result, page })
      return
    }
    const controller = new AbortController()
    searchController.current = controller
    setBusy(true)
    setStatus(0)
    try {
      const res = await fetch('/api/public-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: query.trim(),
          allowHttp: http && allowHttp,
          mode: searchMode,
          category,
          sort_by: sort,
          page,
          min_stars: stars,
          threshold,
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(21000)]),
      })
      if (controller.signal.aborted) return
      if (!res.ok) {
        setStatus(res.status)
        return
      }
      const data = await res.json()
      if (!controller.signal.aborted) setResult(data)
    } catch {
      if (!controller.signal.aborted) setStatus(502)
    } finally {
      if (controller === searchController.current) {
        searchController.current = null
        setBusy(false)
      }
    }
  }
  const { skills, pagination } = result ? catalogPage(result) : { skills: [] }
  return (
    <main hidden={!active} className="dsh-page dsh-discover-page">
      <h1>发现技能</h1>
      {http ? (
        <label className="sn-confirm sn-search-permission">
          <input type="checkbox" checked={allowHttp} onChange={(e) => consent(e.target.checked)} />
          {zh
            ? '允许通过 HTTP 搜索公共目录。只输入公开关键词，安装前请核对 GitHub 来源。'
            : 'Allow public searches over HTTP. Use public terms only and verify the GitHub source before installing.'}
        </label>
      ) : (
        <p className="web-caption">
          {allowed
            ? zh
              ? '通过 HTTPS 搜索已配置的目录。'
              : 'Search the configured catalog over HTTPS.'
            : zh
              ? '请在设置中检查检索服务。'
              : 'Check the catalog configuration in Settings.'}
        </p>
      )}
      <form
        className="dsh-search"
        onSubmit={(e) => {
          e.preventDefault()
          void search()
        }}
      >
        <div className="dsh-search-row">
          <label className="dsh-search-input">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="搜索技能"
              placeholder={searchMode === 'keyword' ? '输入技能名称或关键词' : '描述你想完成的任务'}
              required
              maxLength={240}
              value={query}
              onChange={(e) => changeFilters({ query: e.target.value })}
            />
          </label>
          <button className="primary-button" disabled={busy || !hasQuery || !allowed}>
            搜索
          </button>
          {busy && searchController.current && (
            <button type="button" onClick={() => searchController.current?.abort()}>
              取消搜索
            </button>
          )}
        </div>
        <div className="dsh-filters-bar" role="group" aria-label="筛选条件">
          <label className="dsh-filter-item">
            <span>检索方式</span>
            <Select
              compact
              aria-label="检索方式"
              value={searchMode}
              onValueChange={(searchMode) => changeFilters({ searchMode })}
            >
              <option value="keyword">关键词</option>
              <option value="vector">语义</option>
            </Select>
          </label>
          <label className="dsh-filter-item">
            <span>分类</span>
            <Select
              compact
              aria-label="技能分类"
              value={category}
              onValueChange={(value) => {
                changeFilters({ category: value })
              }}
            >
              <option value="">全部</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {categoryLabel(item)}
                </option>
              ))}
            </Select>
          </label>
          {searchMode === 'keyword' && (
            <label className="dsh-filter-item">
              <span>排序</span>
              <Select
                compact
                aria-label="排序"
                value={sort}
                onValueChange={(sort) => changeFilters({ sort })}
              >
                <option value="relevance">相关度</option>
                <option value="stars">星标</option>
                <option value="recent">最近更新</option>
              </Select>
            </label>
          )}
          <button
            type="button"
            className="dsh-filter-toggle"
            aria-expanded={moreFilters}
            onClick={() => changeFilters({ moreFilters: !moreFilters })}
          >
            <SlidersHorizontal size={13} strokeWidth={1.9} aria-hidden="true" />
            <span>更多筛选</span>
          </button>
        </div>
        {moreFilters && (
          <div className="dsh-filters-advanced" role="group" aria-label="更多筛选条件">
            {searchMode === 'keyword' && (
              <label className="dsh-filter-item dsh-filter-number">
                <span>最低星标数</span>
                <input
                  aria-label="最低星标数"
                  type="number"
                  min="0"
                  value={stars}
                  onChange={(e) => changeFilters({ stars: Number(e.target.value) })}
                />
              </label>
            )}
            {searchMode === 'vector' && (
              <label className="dsh-filter-item dsh-filter-number">
                <span>最低相似度</span>
                <input
                  aria-label="最低相似度"
                  type="number"
                  min="0"
                  max="1"
                  step="0.05"
                  value={threshold}
                  onChange={(e) => changeFilters({ threshold: Number(e.target.value) })}
                />
              </label>
            )}
          </div>
        )}
      </form>
      {status !== 0 && (
        <div className="error-banner" role="alert">
          {status === 429
            ? zh
              ? '请求过于频繁，请稍后重试。'
              : 'Too many requests. Try again later.'
            : status === 400
              ? zh
                ? '请检查搜索词和筛选条件。'
                : 'Check the query and filters.'
              : zh
                ? '暂时无法连接公共目录。可以重试或在官网搜索。'
                : 'Catalog unavailable. Retry or search on the website.'}
          <a href="https://skillnet.openkg.cn/resources" target="_blank" rel="noreferrer">
            SkillNet ↗
          </a>
        </div>
      )}
      {!result && !busy && !status && (
        <div className="web-ideas">
          <span>{zh ? '试试这些关键词' : 'Try a keyword'}</span>
          {['code review', 'research', 'writing', 'data visualization'].map((word) => (
            <button key={word} onClick={() => changeFilters({ query: word })}>
              {word}
            </button>
          ))}
        </div>
      )}
      <div className="web-paging" aria-live="polite">
        {busy ? (
          <span role="status">{zh ? '正在检索…' : 'Searching…'}</span>
        ) : (
          result && (
            <span>
              {result.mode === 'vector'
                ? zh
                  ? '语义匹配'
                  : 'Semantic matches'
                : zh
                  ? '搜索结果'
                  : 'Results'}{' '}
              {(result.mode === 'vector' ? result.skills.length : result.total).toLocaleString()}
            </span>
          )
        )}
        {pagination && (
          <>
            <button
              disabled={busy || !pagination.previous}
              onClick={() => search(pagination.previous || 1)}
            >
              上一页
            </button>
            <span>{zh ? pagination.label : 'Page ' + result?.page}</span>
            <button
              disabled={busy || !pagination.hasNext}
              onClick={() => search((result?.page || 1) + 1)}
            >
              下一页
            </button>
          </>
        )}
      </div>
      {result && !skills.length && !busy && (
        <p role="status">
          {zh ? '没有匹配的技能。试试更短的关键词。' : 'No matches. Try a shorter query.'}
        </p>
      )}
      <div className="dsh-catalog">
        {skills.map((skill, index) => {
          const source = github(skill.skill_url)
          return (
            <article className="dsh-card" key={String(skill.skill_url) + index}>
              <div className="dsh-catalog-card-heading">
                <h2 translate="no">{skill.skill_name}</h2>
                <span>{categoryLabel(skill.category || '')}</span>
              </div>
              <p className="dsh-catalog-description" translate="no">
                {skill.skill_description}
              </p>
              <div className="dsh-catalog-meta">
                {source ? (
                  <a
                    className="dsh-catalog-repository"
                    href={source.href}
                    target="_blank"
                    rel="noreferrer"
                    title={source.href}
                  >
                    <span translate="no">
                      {skill.repo_name || source.pathname.split('/').slice(1, 3).join('/')}
                    </span>
                    <ExternalLink size={13} />
                  </a>
                ) : (
                  <span translate="no">{skill.repo_name}</span>
                )}
                {source &&
                  !source.search &&
                  !source.hash &&
                  /^\/[^/]+\/[^/]+\/(?:tree\/[^/]+(?:\/.*)?|blob\/[^/]+\/(?:.*\/)?SKILL\.md)$/.test(
                    source.pathname,
                  ) && (
                    <button
                      type="button"
                      className="sn-preview"
                      onClick={() => open({ kind: 'download', url: source.href })}
                    >
                      {zh ? '预览安装' : 'Preview install'}
                    </button>
                  )}
                <span className="dsh-catalog-stars" title={String(skill.stars)}>
                  <Star size={14} fill="currentColor" />
                  {starLabel(skill.stars)}
                </span>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
