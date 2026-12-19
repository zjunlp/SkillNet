import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { X, LoaderCircle, CheckCircle2, TriangleAlert } from 'lucide-react'
import type { WorkbenchContext } from './App'
import { useHostLocale } from './i18n'

type Kind = 'create' | 'validate' | 'download' | 'analyze' | 'evaluate'
type Request = {
  kind: Kind
  url?: string
  skill?: string
  text?: string
  edit?: (doc: string) => void
}
type Check = { valid: boolean; errors: string[]; warnings: string[] }
type Package = {
  name: string
  document: string
  files: string[]
  conflict?: boolean
  blocked?: boolean
  validation: Check
}
type Result = {
  state: 'running' | 'done' | 'ready' | 'installed' | 'failed' | 'cancelled'
  packages?: Package[]
  backup?: string
  error?: string
  validation?: Check
  count?: number
  relations?: number
  ratings?: Record<string, { level: string; reason: string }>
}
type Capabilities = {
  model: boolean
  embedding: boolean
  graph: boolean
  transport: 'http' | 'https' | 'unavailable'
}
type Workspace = {
  open: (req: Request) => void
  library: { current?: WorkbenchContext }
  caps?: Capabilities
  recheck: () => void
}
const Operations = createContext<Workspace | null>(null)

export function useActions() {
  const actions = useContext(Operations)
  if (!actions) throw new Error('Workbench unavailable')
  return actions
}

export function useLibraryBinding(context: WorkbenchContext) {
  const { library } = useActions()
  useLayoutEffect(() => {
    library.current = context
    return () => {
      library.current = undefined
    }
  })
}

export function Actions({ children }: { children: ReactNode }) {
  const library = useRef<WorkbenchContext | undefined>(undefined)
  const [caps, setCaps] = useState<Capabilities>()
  const [request, setRequest] = useState<Request>()
  const recheck = () => {
    void fetch('/api/capabilities', { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw Error()
        return res.json()
      })
      .then(setCaps)
      .catch(() => setCaps(undefined))
  }
  useEffect(recheck, [])
  return (
    <Operations.Provider value={{ library, caps, recheck, open: setRequest }}>
      {children}
      {request && <Review request={request} close={() => setRequest(undefined)} />}
    </Operations.Provider>
  )
}

export function Diagnostics() {
  const zh = useHostLocale() === 'zh'
  const { caps, recheck } = useActions()
  const fields = [
    zh ? '对话模型' : 'Chat model',
    zh ? '嵌入服务' : 'Embeddings',
    zh ? '建图依赖' : 'Graph dependencies',
  ]
  return (
    <div className="dsh-card sn-config">
      <div className="web-head">
        <h2>{zh ? '本地 SDK 配置' : 'Local SDK configuration'}</h2>
        <button type="button" onClick={recheck}>
          {zh ? '重新检查' : 'Check again'}
        </button>
      </div>
      <p>
        {zh
          ? '以下仅检查配置是否齐全。密钥留在 Python 服务端。'
          : 'These checks run locally without contacting a provider. Keys stay on the server.'}
      </p>
      {caps ? (
        <ul>
          {[caps.model, caps.embedding, caps.graph].map((ok, i) => (
            <li key={i}>
              {fields[i]}
              <span>{ok ? (zh ? '已配置' : 'Configured') : zh ? '未配置' : 'Missing'}</span>
            </li>
          ))}
          <li>
            {zh ? '检索连接' : 'Catalog transport'}
            <span>{caps.transport.toUpperCase()}</span>
          </li>
        </ul>
      ) : (
        <p role="status">{zh ? '未能读取配置。' : 'Configuration unavailable.'}</p>
      )}
      <p>
        {zh
          ? '在终端配置模型，重新检查后即可使用。构建关系图还需安装 graph 扩展。'
          : 'Configure providers in your terminal, then check again. Graph analysis also needs the graph extra.'}
      </p>
      <pre>skillnet configure --interactive{'\n'}pip install "skillnet-ai[ui,graph]"</pre>
    </div>
  )
}

async function send(data: object): Promise<Result> {
  const response = await fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(30000),
  })
  const result = await response.json()
  if (!result.state) throw new Error('Service unavailable')
  return result
}
const identifier = () => crypto.randomUUID().replaceAll('-', '')
function Review({ request, close }: { request: Request; close: () => void }) {
  const zh = useHostLocale() === 'zh'
  const t = (en: string, cn: string) => (zh ? cn : en)
  const { library, caps } = useActions()
  const { kind } = request
  const [source] = useState(() => library.current?.library?.sourcePath || '')
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState<Result>()
  const [selected, select] = useState(0)
  const [replace, setReplace] = useState(false)
  const [id, setId] = useState(identifier)
  const [sending, setSending] = useState(false)
  const [offline, setOffline] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const model = kind === 'create' || kind === 'analyze' || kind === 'evaluate'
  const missing =
    model && (!caps?.model || (kind === 'analyze' && (!caps.graph || !caps.embedding)))
  const titles = {
    create: t('Generate a skill', '生成技能'),
    evaluate: t('Evaluate skill', '评估技能'),
    analyze: t('Analyze library', '分析技能库'),
    validate: t('Check and save draft', '检查并保存草稿'),
    download: t('Review installation', '检查安装包'),
  }
  const labels: Record<string, string> = {
    safety: '安全性',
    completeness: '完整性',
    executability: '可执行性',
    maintainability: '可维护性',
    cost_awareness: '成本意识',
  }
  const errors: Record<string, string> = {
    config: t('Configure the required services in Settings.', '请先按照设置页的说明配置服务。'),
    conflict: t(
      'The destination changed. Review a fresh copy before replacing it.',
      '目标目录已变化，请重新预览后再替换。',
    ),
    invalid: t(
      'Check the library path, skill name and source files. Reconnect if the server restarted.',
      '请检查目录、技能名和源文件。服务重启后请重新连接。',
    ),
    create: t(
      'Generation failed. Check the configured model and revise the prompt.',
      '生成失败，请检查模型配置或修改需求。',
    ),
    evaluate: t(
      'Evaluation failed. Check the local files and model settings.',
      '评估失败，请检查本地文件与模型配置。',
    ),
    validate: t(
      'The SDK could not read the draft. Check its name and YAML header.',
      'SDK 无法读取草稿，请检查名称和 YAML 文件头。',
    ),
    analyze: t(
      'Analysis failed. Check skill files, embeddings and model settings.',
      '分析失败，请检查技能文件、嵌入服务和对话模型。',
    ),
    expired: t(
      'This task expired. Check the library before starting again.',
      '任务已过期，请在重试前检查技能库。',
    ),
    busy: t('Another task is running. Try again shortly.', '另有任务正在运行，请稍后重试。'),
    restore: t(
      'Restore the previous folder from the backup below.',
      '请从下方备份路径恢复旧目录。',
    ),
    download: t(
      'Could not fetch a complete public GitHub package. Check its URL and try again later.',
      '未能取得完整的公开 GitHub 技能包。请检查来源或稍后重试。',
    ),
  }
  const pkg = result?.packages?.[selected]
  const check = pkg?.validation ?? result?.validation
  const running = result?.state === 'running'
  const [blocked, setBlocked] = useState(false)
  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  function accept(next: Result) {
    setOffline(false)
    setResult(next)
    if (
      (next.state === 'installed' || (kind === 'analyze' && next.state === 'done')) &&
      source === library.current?.library?.sourcePath
    )
      library.current?.refresh()
  }
  useEffect(() => {
    if (!running || offline || sending || blocked) return
    let valid = true
    const timer = setTimeout(() => {
      void send({ id, kind: 'poll' })
        .then((r) => {
          if (valid) accept(r)
        })
        .catch(() => {
          if (valid) setOffline(true)
        })
    }, 650)
    return () => {
      valid = false
      clearTimeout(timer)
    }
  }, [result, offline, id, sending, blocked])
  async function submit(install = false) {
    if (sending || blocked) return
    setSending(true)
    setResult({ state: 'running' })
    try {
      const input = install
        ? { id, kind: 'install', skill: pkg?.name, replace, confirmed: true }
        : {
            id,
            kind,
            url: request.url,
            skill: request.skill,
            text: request.text,
            prompt,
            sourcePath: source,
            confirmed: true,
          }
      accept(await send(input))
    } catch {
      setOffline(true)
    } finally {
      setSending(false)
    }
  }
  async function dismiss(retry = false) {
    if (sending || blocked) return
    setBlocked(true)
    try {
      if (result) await send({ id, kind: 'cancel' })
      if (retry) {
        setResult(undefined)
        setId(identifier())
        select(0)
        setReplace(false)
        setOffline(false)
      } else close()
    } catch {
      if (running) setOffline(true)
      else close()
    } finally {
      setBlocked(false)
    }
  }
  useEffect(() => {
    if (!running) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])
  const configLink = (
    <a href="#settings" onClick={() => void dismiss()}>
      {t('Open settings', '打开设置')}
    </a>
  )
  return (
    <dialog
      className="sn-review"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        if (!running) void dismiss()
      }}
      aria-labelledby="sn-review-label"
    >
      <div className="sn-review-title">
        <h2 id="sn-review-label">{titles[kind]}</h2>
        {!running && (
          <button aria-label={t('Close', '关闭')} onClick={() => void dismiss()}>
            <X size={18} />
          </button>
        )}
      </div>
      <div className="sn-review-body">
        {source && (
          <div className="sn-location" translate="no">
            {source}
            {request.skill && ' / ' + request.skill}
          </div>
        )}
        {request.url && (
          <div className="sn-location" translate="no">
            {request.url}
          </div>
        )}
        {!result && (
          <>
            {kind === 'create' && (
              <textarea
                autoFocus
                rows={5}
                maxLength={8192}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t(
                  'Describe the task, inputs and expected output.',
                  '描述任务、输入和预期输出。',
                )}
              />
            )}
            {kind === 'download' && (
              <p>
                {t(
                  'Check the repository above. A public GitHub copy will be downloaded for review. Nothing will be installed yet.',
                  '请核对上方仓库地址。将从 GitHub 获取公开副本供检查，确认后才会安装。',
                )}
              </p>
            )}
            {kind === 'validate' && (
              <p>
                {t(
                  'Check the draft locally with the SDK. Review the files before saving.',
                  '使用 SDK 在本地检查草稿，保存前可以核对文件。',
                )}
              </p>
            )}
            {model && (
              <p>
                {kind === 'analyze'
                  ? t(
                      'Send local skill instructions to the configured model and embedding service. A successful analysis updates .skillnet.',
                      '将本地技能说明发送给已配置的模型和嵌入服务，成功后更新 .skillnet 索引。',
                    )
                  : kind === 'evaluate'
                    ? t(
                        'Send the selected skill and supporting files to the configured model for review.',
                        '将选中技能和配套文件发送给已配置的模型进行评估。',
                      )
                    : t(
                        'Send this prompt to your configured model. Review generated files before saving.',
                        '将以上需求发给已配置的模型，生成的文件可在保存前预览。',
                      )}{' '}
                {t('Provider charges may apply.', '服务商可能收费。')}
              </p>
            )}
            {missing && (
              <p role="alert">
                {errors.config} {configLink}
              </p>
            )}
          </>
        )}
        {offline ? (
          <p role="alert">
            {t(
              'Connection lost. Check status before retrying.',
              '连接中断，请先重新查询任务状态。',
            )}
          </p>
        ) : (
          running && (
            <p role="status">
              <LoaderCircle size={16} /> {t('Working…', '处理中…')}
            </p>
          )
        )}
        {result?.state === 'failed' && (
          <p role="alert">
            <TriangleAlert size={16} /> {errors[result.error || 'invalid']}
          </p>
        )}
        {result?.count !== undefined && (
          <p role="status">
            {t('Index updated', '已更新索引')} <br />
            {result.count} {t('skills', '个技能')} / {result.relations}{' '}
            {t('relationships', '条关系')}
          </p>
        )}
        {result?.ratings &&
          Object.entries(result.ratings).map(([key, r]) => (
            <section key={key}>
              <strong>
                {zh ? labels[key] : key.replaceAll('_', ' ')} — {r.level}
              </strong>
              <p translate="no">{r.reason}</p>
            </section>
          ))}
        {result?.packages && result.packages.length > 1 && (
          <select
            value={selected}
            onChange={(e) => {
              select(Number(e.target.value))
              setReplace(false)
            }}
          >
            {result.packages.map((item, i) => (
              <option key={item.name} value={i}>
                {item.name}
              </option>
            ))}
          </select>
        )}
        {check && (
          <>
            <p role="status">
              {check.valid
                ? t('SDK validation passed', 'SDK 校验通过')
                : t('Fix the following issues', '请修正以下问题')}
            </p>
            {[...check.errors, ...check.warnings].map((m, i) => (
              <p key={i} translate="no">
                {m}
              </p>
            ))}
          </>
        )}
        {pkg && (
          <>
            <div className="sn-location" translate="no">
              {pkg.name} / {pkg.files.join(', ')}
            </div>
            <pre translate="no">{pkg.document}</pre>
            {!source && (
              <p>
                {t(
                  'Connect a local folder in My library to install skills.',
                  '请在“我的技能库”连接本地目录后再安装。',
                )}
              </p>
            )}
            {pkg.blocked && (
              <p role="alert">
                {t(
                  'The destination is not a replaceable skill folder.',
                  '目标目录不是可替换的技能文件夹。',
                )}
              </p>
            )}
            {pkg.conflict && (
              <label className="sn-confirm">
                <input
                  type="checkbox"
                  checked={replace}
                  onChange={(e) => setReplace(e.target.checked)}
                />
                {t(
                  'Replace the entire existing folder and retain a backup, including any extra files.',
                  '替换整个同名目录，并保留包含原有附加文件的备份。',
                )}
              </label>
            )}
          </>
        )}
        {result?.state === 'installed' && (
          <p role="status">
            <CheckCircle2 size={16} /> {t('Saved to your library.', '已保存到技能库。')}
          </p>
        )}
        {result?.backup && (
          <p>
            {t('Previous folder', '原目录备份')} <code translate="no">{result.backup}</code>
          </p>
        )}
      </div>
      <div className="sn-toolbar">
        <button disabled={sending || blocked} onClick={() => void dismiss()}>
          {running ? t('Cancel task', '取消任务') : t('Close', '关闭')}
        </button>
        {offline && (
          <>
            <button onClick={close}>{t('Leave', '离开')}</button>
            <button onClick={() => setOffline(false)}>{t('Check status', '查询状态')}</button>
          </>
        )}
        {!result && !missing && (
          <button
            className="sn-run"
            disabled={sending || (kind === 'create' && !prompt.trim())}
            onClick={() => void submit()}
          >
            {model
              ? t('Confirm and run', '确认运行')
              : kind === 'download'
                ? t('Fetch preview', '获取预览')
                : t('Check draft', '检查草稿')}
          </button>
        )}
        {result?.state === 'failed' && !result.backup && (
          <button disabled={blocked} onClick={() => void dismiss(true)}>
            {t('Try again', '重试')}
          </button>
        )}
        {pkg && request.edit && (
          <button
            onClick={() => {
              request.edit?.(pkg.document)
              void dismiss()
            }}
          >
            {t('Edit SKILL.md', '编辑 SKILL.md')}
          </button>
        )}
        {pkg && source && !pkg.blocked && check?.valid && (
          <button
            className="sn-run"
            disabled={sending || (pkg.conflict && !replace)}
            onClick={() => void submit(true)}
          >
            {pkg.conflict
              ? t('Replace with backup', '备份并替换')
              : t('Install in library', '安装到技能库')}
          </button>
        )}
      </div>
    </dialog>
  )
}
