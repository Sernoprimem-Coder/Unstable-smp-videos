import { Component } from 'react';
import ErrorState from './ErrorState';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return <div className="page"><ErrorState title="This page crashed" message={this.state.error.message} onRetry={() => this.setState({ error: null })} /></div>;
    }
    return this.props.children;
  }
}
