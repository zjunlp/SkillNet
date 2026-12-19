import 'virtual:workbench.css'
import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { BookOpen, ExternalLink, Globe2, Moon, Sun } from 'lucide-react'
import { Discover } from './Discover'
import { Author } from './Author'
import { Actions, Diagnostics } from './Actions'
import { PanelBoundary, PanelFailure } from './PanelBoundary'
import App from './App'
import { chooseLanguage, restoreLanguagePreference, useHostLocale } from './i18n'

function preference(key: string) {
  try {
    return localStorage.getItem('skillnet-web-' + key)
  } catch {
    return null
  }
}
restoreLanguagePreference(
  preference('language') || (navigator.language.startsWith('zh') ? 'zh' : 'en'),
)
function Workbench() {
  const zh = useHostLocale() === 'zh'
  const [dark, setDark] = useState(
    () =>
      (preference('theme') ||
        (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark',
  )
  useEffect(() => {
    document.body.toggleAttribute('data-ds-dark-theme', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    document.documentElement.lang = zh ? 'zh-CN' : 'en'
    try {
      localStorage.setItem('skillnet-web-theme', dark ? 'dark' : 'light')
    } catch {}
  }, [zh, dark])
  const theme = zh ? (dark ? '浅色模式' : '深色模式') : dark ? 'Light mode' : 'Dark mode'
  const tabs = ['workbench', 'discover', 'create', 'settings']
  const fromURL = () =>
    tabs.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'workbench'
  const [tab, setTab] = useState(fromURL)
  useEffect(() => {
    const sync = () => setTab(fromURL())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.querySelector('.web-client')?.scrollTo(0, 0)
  }, [tab])
  const header = (
    <div className="dsh-nav-wrap">
      <nav className="dsh-nav" aria-label="SkillNet">
        {tabs.map((name, i) => (
          <button
            key={name}
            data-page={name}
            aria-current={tab === name ? 'page' : undefined}
            onClick={() => {
              location.hash = name
            }}
          >
            {
              (zh
                ? ['我的技能库', '发现', '创建', '设置']
                : ['My library', 'Discover', 'Create', 'Settings'])[i]
            }
          </button>
        ))}
      </nav>
    </div>
  )
  return (
    <div
      className={'skillnet-shell web-client ' + (tab === 'workbench' ? '' : 'dsh-other-page')}
      data-workbench-polish="true"
    >
      <Actions>
        <PanelBoundary
          fallback={(retry) => (
            <>
              <header className="site-header">{header}</header>
              <PanelFailure retry={retry} />
            </>
          )}
        >
          <App headerActions={header} compactControls />
        </PanelBoundary>
        <PanelBoundary fallback={(retry) => tab === 'discover' && <PanelFailure retry={retry} />}>
          <Discover active={tab === 'discover'} zh={zh} />
        </PanelBoundary>
        <PanelBoundary fallback={(retry) => tab === 'create' && <PanelFailure retry={retry} />}>
          <Author active={tab === 'create'} zh={zh} />
        </PanelBoundary>
        <main hidden={tab !== 'settings'} className="dsh-page web-settings">
          <h1>{zh ? '设置' : 'Settings'}</h1>
          <div className="dsh-card">
            <div className="web-pref">
              <div>
                <h2>{zh ? '界面语言' : 'Language'}</h2>
                <span translate="no">{zh ? '简体中文' : 'English'}</span>
              </div>
              <button
                className="lang"
                translate="no"
                onClick={() => chooseLanguage(zh ? 'en' : 'zh')}
              >
                <Globe2 size={16} />
                {zh ? 'English' : '简体中文'}
              </button>
            </div>
            <div className="web-pref">
              <div>
                <h2>{zh ? '外观' : 'Appearance'}</h2>
                <span>{zh ? (dark ? '深色' : '浅色') : dark ? 'Dark' : 'Light'}</span>
              </div>
              <button className="theme" onClick={() => setDark((d) => !d)}>
                {dark ? <Sun size={16} /> : <Moon size={16} />}
                {theme}
              </button>
            </div>
          </div>
          <Diagnostics />
          <div className="dsh-card">
            <h2>{zh ? '工作台与数据' : 'Workbench and data'}</h2>
            <p>
              {zh
                ? '目录连接和导入的图谱保存在当前浏览器中。断开技能库只移除连接，磁盘文件不会被删除。'
                : 'Library connections and imported graphs stay in this browser. Disconnecting leaves files on disk.'}
            </p>
            <p>
              {zh
                ? '草稿保存在本标签页。提交搜索时才会联系公共目录，调用模型前需确认。'
                : 'Drafts stay in this tab. Discover contacts the catalog only on search. Model calls require confirmation.'}
            </p>
            <div className="web-actions">
              <a
                href="https://github.com/zjunlp/SkillNet/tree/main/skillnet-ai"
                target="_blank"
                rel="noreferrer"
              >
                <BookOpen size={16} />
                {zh ? '使用文档' : 'Guide'}
              </a>
              <a href="https://skillnet.openkg.cn/resources" target="_blank" rel="noreferrer">
                {zh ? '公共技能库' : 'Public catalog'}
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </main>
      </Actions>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Workbench />)
