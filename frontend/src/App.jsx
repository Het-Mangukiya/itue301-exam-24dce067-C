import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
              element={<Suspense fallback={<main className="page-shell"><p className="notice">Loading agent tools…</p></main>}><AgentPanel /></Suspense>}
              path="/agent"
            />
          </Route>
          <Route element={<main className="page-shell"><h1>Page not found</h1></main>} path="*" />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
