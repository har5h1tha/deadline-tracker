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
      await authenticate(isLogin ? "login" : "register", form);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card auth">
      <h1>{isLogin ? "Welcome back" : "Create account"}</h1>
      <form onSubmit={onSubmit}>
        {!isLogin && (
          <input name="name" placeholder="Name" value={form.name} onChange={onChange} />
        )}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={onChange} />
        <input name="password" type="password" placeholder="Password (min 6)" value={form.password} onChange={onChange} />
        {error && <p className="error">{error}</p>}
        <button disabled={loading}>{loading ? "Please wait..." : isLogin ? "Log in" : "Sign up"}</button>
      </form>
      <p>
        {isLogin ? "New here? " : "Have an account? "}
        <Link to={isLogin ? "/register" : "/login"}>{isLogin ? "Sign up" : "Log in"}</Link>
      </p>
    </div>
  );
}