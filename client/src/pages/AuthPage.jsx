import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../authContext";
import { errorMessage } from "../api";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await authenticate(isLogin ? "login" : "register", form);
      if (isLogin) navigate("/");
      else navigate("/verify-pending", { state: { email: form.email, message: data.message } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <p className="label">Deadline Tracker</p>
        <h1 className="display">{isLogin ? "Welcome back." : "Start tracking."}</h1>
        <p className="auth-sub">
          {isLogin
            ? "Log in to see what needs your attention first."
            : "Never miss a lab, assignment or exam again."}
        </p>

        <form className="auth-form" onSubmit={onSubmit}>
          {!isLogin && (
            <div className="field">
              <label className="label" htmlFor="name">Name</label>
              <input id="name" name="name" className="input" autoComplete="name"
                placeholder="Your name" value={form.name} onChange={onChange} />
            </div>
          )}
          <div className="field">
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" className="input" autoComplete="email"
              placeholder="you@college.edu" value={form.email} onChange={onChange} />
          </div>
          <div className="field">
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="input"
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder="At least 8 characters" value={form.password} onChange={onChange} />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        {isLogin && <p className="auth-switch"><Link to="/forgot-password">Forgot password?</Link></p>}
        <p className="auth-switch">
          {isLogin ? "New here? " : "Already have an account? "}
          <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Log in"}</Link>
        </p>
      </div>
    </main>
  );
}