import { parseSnapshot } from './data'
import type { Dataset } from './data'

export interface LocalLibrary {
  id: string
  name: string
  sourcePath: string
  indexPath?: string
  managed?: boolean
  issue?: string
}

export interface LocalLibraryData {
  connection?: LocalLibrary
  source: Dataset
  analysis: Dataset | null
  analysisRevision?: string | null
  analysisMode?: 'model' | 'vector' | null
  analysisStatus: 'missing' | 'ready' | 'error'
  analysisError: string | null
  warnings: string[]
  changedSkills: number
  removedSkills: number
  addedSkills: number
}

interface LocalResponse extends Omit<LocalLibraryData, 'analysis'> {
  name: string
  sourcePath: string
  graph: unknown | null
}

export function unifiedLibrary(data: LocalLibraryData): Dataset {
  const analyzed = new Map(data.analysis?.skills.map((skill) => [skill.id, skill]))
  // Read current files and attach only the saved profile. Evidence opens the
  // untouched snapshot separately, never the current file's shifted lines.
  return {
    ...data.source,
    skills: data.source.skills.map((skill) => {
      const profile = analyzed.get(skill.id)?.profile
      return profile ? { ...skill, profile } : skill
    }),
  }
}

async function localRequest(body: object, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch('/api/local-library', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Start the local service with skillnet ui to use folders.')
  }
  const value = await response.json()
  if (!response.ok)
    throw new Error(value.error || value.detail || 'Could not read the local skill library.')
  return value
}

export async function initialLibraryPath(): Promise<string | null> {
  try {
    const response = await fetch('/api/config', { signal: AbortSignal.timeout(5000) })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
      return null
    const value = await response.json()
    return typeof value.sourcePath === 'string' ? value.sourcePath : null
  } catch {
    return null
  }
}

export async function createDefaultLibrary(signal: AbortSignal): Promise<string> {
  const value = (await localRequest({ action: 'create-default' }, signal)) as { sourcePath: string }
  return value.sourcePath
}

export async function readLocalLibrary(
  library: LocalLibrary,
  signal?: AbortSignal,
  location?: { indexPath: string | null },
) {
  const timeout = AbortSignal.timeout(30000)
  const value = (await localRequest(
    { sourcePath: library.sourcePath, indexPath: library.indexPath || null, ...location },
    signal ? AbortSignal.any([timeout, signal]) : timeout,
  )) as LocalResponse
  return {
    ...parseLocalResponse(value),
    connection: {
      ...library,
      sourcePath: value.sourcePath || library.sourcePath,
      name: value.name || library.name,
    },
  }
}
export function parseLocalResponse(value: LocalResponse): LocalLibraryData {
  if (
    value?.source?.kind !== 'source' ||
    typeof value.source.title !== 'string' ||
    !Array.isArray(value.source.relations) ||
    !Array.isArray(value.source.skills) ||
    value.source.skills.some(
      (skill) =>
        !skill ||
        [skill.id, skill.name, skill.description, skill.source, skill.path].some(
          (field) => typeof field !== 'string',
        ),
    )
  )
    throw new Error('技能库返回的数据格式不正确。')
  let analysis: Dataset | null = null
  let analysisError = typeof value.analysisError === 'string' ? value.analysisError : null
  try {
    if (value.graph) analysis = parseSnapshot(value.graph, `${value.name} / 分析结果`)
  } catch (error) {
    analysisError = error instanceof Error ? error.message : '分析快照格式不正确。'
  }
  return {
    connection:
      typeof value.connection?.id === 'string' &&
      typeof value.connection.name === 'string' &&
      typeof value.connection.sourcePath === 'string'
        ? { ...value.connection, id: `local:${value.connection.id}` }
        : undefined,
    source: value.source,
    analysis,
    analysisRevision: typeof value.analysisRevision === 'string' ? value.analysisRevision : null,
    analysisMode: analysis
      ? (value.graph as { embedding_model?: string }).embedding_model === ''
        ? 'model'
        : 'vector'
      : null,
    analysisError,
    analysisStatus: analysisError ? 'error' : analysis ? 'ready' : 'missing',
    warnings: Array.isArray(value.warnings)
      ? value.warnings.filter((message) => typeof message === 'string')
      : [],
    changedSkills:
      value.changedSkills > 0 && Number.isSafeInteger(value.changedSkills)
        ? value.changedSkills
        : 0,
    removedSkills:
      value.removedSkills > 0 && Number.isSafeInteger(value.removedSkills)
        ? value.removedSkills
        : 0,
    addedSkills:
      value.addedSkills > 0 && Number.isSafeInteger(value.addedSkills) ? value.addedSkills : 0,
  }
}
