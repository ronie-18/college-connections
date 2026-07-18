import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
          <div className="card max-w-lg space-y-3">
            <h1 className="font-display text-xl font-bold text-slate-950">Something went wrong</h1>
            <p className="text-sm text-slate-600">{this.state.error.message || 'The page failed to render.'}</p>
            <button className="btn-primary" onClick={() => window.location.assign('/dashboard')}>
              Reload dashboard
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
