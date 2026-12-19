import { Component } from 'react'
import type { ReactNode } from 'react'

export class PanelBoundary extends Component<
  {
    children: ReactNode
    fallback: (retry: () => void) => ReactNode
  },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  retry = () => this.setState({ failed: false })
  render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children
  }
}

export function PanelFailure({ retry }: { retry: () => void }) {
  return (
    <main className="sn-page">
      <div className="sn-card">
        <p role="alert">SkillNet 无法显示此页面。</p>
        <div className="sn-row">
          <button type="button" onClick={retry}>
            重试
          </button>
        </div>
      </div>
    </main>
  )
}
