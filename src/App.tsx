import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
const Study = lazy(() => import('./study/Study'));
const SealedCase = lazy(() => import('./mystery/SealedCase'));
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error', error, info.componentStack);
  }
  render() {
    return this.state.failed ? (
      <main className="error-page">
        <h1>调查暂时中断</h1>
        <p>页面遇到意外错误。请重新载入，已保存的证据仍会保留。</p>
        <button className="button primary" onClick={() => window.location.reload()}>
          重新载入
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <Suspense fallback={<main role="status">正在打开牌桌…</main>}>
          <Routes>
            <Route path="/" element={<Study />} />
            <Route path="/sealed-case" element={<SealedCase />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </ErrorBoundary>
  );
}
