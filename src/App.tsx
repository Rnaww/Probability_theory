import {
  useEffect,
  useState,
  Component,
  lazy,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, Fingerprint, Menu, X } from 'lucide-react';
import { Home, Hall } from './pages/Home';
import { FinalReport } from './pages/FinalReport';
import { AssistantPanel } from './components/AssistantPanel';
import { Intro } from './components/Intro';
import { StoreProvider, useStore } from './state/store';
const Study = lazy(() => import('./study/Study'));
const SealedCase = lazy(() => import('./mystery/SealedCase'));
const Case001 = lazy(() => import('./pages/Case001').then((m) => ({ default: m.Case001 })));
const Case002 = lazy(() => import('./pages/Case002').then((m) => ({ default: m.Case002 })));
const Case003 = lazy(() => import('./pages/Case003').then((m) => ({ default: m.Case003 })));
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
function Shell() {
  const { state, setState, storageAvailable } = useStore(),
    [intro, setIntro] = useState(!state.introSeen),
    [menu, setMenu] = useState(false),
    location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
    setMenu(false);
  }, [location.pathname]);
  function closeIntro() {
    setIntro(false);
    setState((s) => ({ ...s, introSeen: true }));
  }
  if (location.pathname === '/' || location.pathname === '/sealed-case')
    return (
      <Suspense fallback={<main role="status">正在打开案卷…</main>}>
        {location.pathname === '/' ? <Study /> : <SealedCase />}
      </Suspense>
    );
  const completed = Object.values(state.evidence).filter(Boolean).length;
  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Fingerprint size={27} />
          </span>
          <span>
            <strong>随机性调查局</strong>
            <small>RANDOMNESS INVESTIGATION BUREAU</small>
          </span>
        </Link>
        <nav className={menu ? 'mobile-open' : ''} aria-label="主导航">
          <NavLink to="/archive" end>
            调查局首页
          </NavLink>
          <NavLink
            to="/hall"
            className={({ isActive }) =>
              isActive || location.pathname.startsWith('/case') ? 'active' : ''
            }
          >
            案件大厅
          </NavLink>
          <NavLink to="/report">
            最终裁决 <span>{completed}/3</span>
          </NavLink>
        </nav>
        <a
          className="source-link"
          href="https://github.com/Rnaww/Probability_theory"
          target="_blank"
          rel="noreferrer"
        >
          开源档案 <ArrowUpRight size={15} />
        </a>
        <button
          className="mobile-menu icon-button"
          onClick={() => setMenu((v) => !v)}
          aria-label="切换导航"
          aria-expanded={menu}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      {!storageAvailable && (
        <div className="storage-warning">
          本机存储不可用，本次仍可完成调查；关闭页面后进度可能丢失。
        </div>
      )}
      <Suspense
        fallback={
          <main className="error-page" role="status">
            <p>正在打开调查档案…</p>
          </main>
        }
      >
        <Routes>
          <Route path="/archive" element={<Home onIntro={() => setIntro(true)} />} />
          <Route path="/hall" element={<Hall />} />
          <Route path="/case001" element={<Case001 />} />
          <Route path="/case002" element={<Case002 />} />
          <Route path="/case003" element={<Case003 />} />
          <Route path="/report" element={<FinalReport />} />
          <Route
            path="*"
            element={
              <main className="error-page">
                <ClipboardList size={35} />
                <h1>未找到这份档案。</h1>
                <Link to="/hall" className="button primary">
                  返回案件大厅
                </Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
      <AssistantPanel />
      {intro && <Intro onClose={closeIntro} />}
    </>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}
