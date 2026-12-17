import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./authContext";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  VerificationPendingPage,
  VerifyEmailPage,
} from "./pages/AccountPages";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="auth-wrap"><p>Checking your session…</p></main>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/verify-pending" element={<VerificationPendingPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route
        path="*"
        element={
          <main className="auth-wrap">
            <div className="auth-card">
              <h1 className="display">Page not found.</h1>
              <p className="auth-sub">The page you requested doesn't exist.</p>
              <Link to="/">Go to the dashboard</Link>
            </div>
          </main>
        }
      />
    </Routes>
  );
}