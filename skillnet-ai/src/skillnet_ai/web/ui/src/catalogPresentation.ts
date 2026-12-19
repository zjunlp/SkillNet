export const categories = [
  'Development',
  'AIGC',
  'Productivity',
  'Business',
  'Research',
  'Lifestyle',
  'Data',
]
// Filter values are the public API's category IDs. Localize only their labels.
const categoryLabels: Record<string, string> = {
  Development: '开发',
  AIGC: '生成式 AI',
  Productivity: '效率',
  Business: '商业',
  Research: '科研',
  Lifestyle: '生活',
  Data: '数据',
}
export function categoryLabel(id: string) {
  return Object.hasOwn(categoryLabels, id) ? categoryLabels[id] : id
}

export const catalogPageSize = 18

type CatalogResult<T> = {
  mode: string
  page: number
  limit: number
  skills: T[]
  total?: number
  hasMore?: boolean
}

export function catalogPage<T>(result: CatalogResult<T>) {
  const { page } = result
  const semantic = result.mode === 'vector'
  const limit = semantic ? catalogPageSize : result.limit
  const total = semantic ? result.skills.length : result.total
  const skills = semantic ? result.skills.slice((page - 1) * limit, page * limit) : result.skills
  const pages = total == null ? undefined : Math.ceil(total / limit)
  const hasNext = pages == null ? (result.hasMore ?? skills.length >= limit) : page < pages
  if (page === 1 && !hasNext) return { skills }

  const current = page.toLocaleString('en-US')
  const pagination = {
    label:
      pages != null && page <= pages
        ? `第 ${current} / ${pages.toLocaleString('en-US')} 页`
        : `第 ${current} 页`,
    // Refreshing a catalog that shrank can leave the requested page past the end.
    previous: page > 1 ? Math.min(page - 1, Math.max(1, pages ?? page)) : null,
    hasNext,
  }
  return { skills, pagination }
}

export function starLabel(value: number) {
  if (!Number.isFinite(value) || value < 1000) return String(value ?? 0)
  return `${Math.round(value / (value < 10_000 ? 100 : 1000)) / (value < 10_000 ? 10 : 1)}k`
}

export function foldRepositories<T extends { skill_url: string; repo_name?: string }>(
  skills: T[],
  expanded: Set<string>,
) {
  const counts = new Map<string, number>()
  const hidden = new Map<string, number>()
  const visible = skills.filter((skill) => {
    const repo = repositoryKey(skill)
    const count = (counts.get(repo) || 0) + 1
    counts.set(repo, count)
    if (count <= 2) return true
    hidden.set(repo, (hidden.get(repo) || 0) + 1)
    return expanded.has(repo)
  })
  return { visible, hidden }
}

function repositoryKey(skill: { skill_url: string; repo_name?: string }) {
  const url = URL.parse(skill.skill_url)
  if (url?.hostname === 'github.com')
    return url.pathname.split('/').slice(1, 3).join('/').toLowerCase()
  return skill.repo_name?.toLowerCase() || skill.skill_url
}
