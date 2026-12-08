import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import BookParcelPage from './pages/BookParcelPage';
import LoginPage from './pages/LoginPage';
import MyParcelsPage from './pages/MyParcelsPage';

const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <Routes>
          <Route element={<LoginPage />} path="/" />
          <Route element={<ProtectedRoute />}>
            <Route element={<BookParcelPage />} path="/book" />
            <Route element={<MyParcelsPage />} path="/my-parcels" />
          </Route>
          <Route element={<ProtectedRoute role="agent" />}>
            <Route
              element={(
                <Suspense fallback={<main className="page-shell"><p className="notice">Loading agent tools…</p></main>}>
                  <AgentPanel />
                </Suspense>
              )}
              path="/agent"
            />
          </Route>
          <Route
            element={(
              <main className="page-shell">
                <section className="empty-state">
                  <span className="empty-icon">404</span>
                  <h1>Page not found</h1>
                  <p>The page you requested does not exist or has been moved.</p>
                  <Link className="button button-primary empty-cta" to="/">Return to SwiftParcel</Link>
                </section>
              </main>
            )}
            path="*"
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
