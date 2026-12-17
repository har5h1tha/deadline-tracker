import { useAuth } from "../authContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <div className="card">
      <h1>Hi {user.name}</h1>
      <button onClick={logout}>Log out</button>
    </div>
  );
}