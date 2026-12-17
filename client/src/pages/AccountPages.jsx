import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../api";
import { useAuth } from "../authContext";

function AccountForm({ title, children, onSubmit, submitLabel }) {
  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <h1 className="display">{title}</h1>
        <form className="auth-form" onSubmit={onSubmit}>
          {children}
          <button className="btn btn-primary btn-block">{submitLabel}</button>
        </form>
        <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
      </section>
    </main>
  );
}

function EmailField({ value, onChange }) {
  return (
    <div className="field">
      <label className="label" htmlFor="email">Email</label>
      <input id="email" className="input" type="email" required autoComplete="email"
        value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

export function VerificationPendingPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [message, setMessage] = useState(location.state?.message || "Check your inbox for a verification link.");
  const [error, setError] = useState("");

  const resend = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/auth/resend-verification", { email });
      setMessage(data.message);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <AccountForm title="Verify your email" onSubmit={resend} submitLabel="Resend verification email">
      <p>{message}</p>
      <EmailField value={email} onChange={setEmail} />
      {error && <p className="form-error" role="alert">{error}</p>}
    </AccountForm>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { setUser } = useAuth();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-email", {
        email: params.get("email"),
        token: params.get("token"),
      });
      setUser(data.user);
      setMessage("Email verified. You can now use Deadline Tracker.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <h1 className="display">Verify your email</h1>
        {message ? <p>{message} <Link to="/">Go to dashboard</Link></p> : (
          <>
            <p>Use the verification link sent to your inbox to activate your account.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-block" onClick={verify} disabled={loading || !params.get("token") || !params.get("email")}>
              {loading ? "Verifying..." : "Verify email"}
            </button>
          </>
        )}
      </section>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <AccountForm title="Reset your password" onSubmit={submit} submitLabel="Send reset link">
      {message && <p role="status">{message}</p>}
      <EmailField value={email} onChange={setEmail} />
      {error && <p className="form-error" role="alert">{error}</p>}
    </AccountForm>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/auth/reset-password", {
        email: params.get("email"),
        token: params.get("token"),
        password,
      });
      setMessage(data.message);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <AccountForm title="Choose a new password" onSubmit={submit} submitLabel="Update password">
      {message && <p role="status">{message}</p>}
      <div className="field">
        <label className="label" htmlFor="password">New password</label>
        <input id="password" className="input" type="password" required minLength={8}
          autoComplete="new-password" value={password}
          onChange={(event) => setPassword(event.target.value)} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </AccountForm>
  );
}
