import { Component, type ReactNode } from 'react'
import { ErrorState } from './states'

/** Shows a readable message instead of a blank screen if a page crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <ErrorState onRetry={() => this.setState({ failed: false })} />
    }
    return this.props.children
  }
}
