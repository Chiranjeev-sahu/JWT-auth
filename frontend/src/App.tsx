import { useEffect, useMemo, useState } from "react";

import axios from "axios";

import client from "./api/client";

type User = {
  _id: string;
  name: string;
  email: string;
};

type Mode = "login" | "signup";

type FormState = {
  name: string;
  identifier: string;
  email: string;
  password: string;
};

const initialForm = {
  name: "",
  identifier: "",
  email: "",
  password: "",
};

const appHighlights = [
  "httpOnly access and refresh cookies",
  "single-user model with token rotation",
  "axios queue that retries after refresh",
];

function App() {
  const [mode, setMode] = useState<Mode>("login");
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<FormState>(initialForm);

  const headerText = useMemo(
    () => (user ? "Session active" : "Refresh-token auth demo"),
    [user],
  );

  useEffect(() => {
    const syncSession = async () => {
      try {
        const response = await client.get("/auth/me");
        setUser(response.data.data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    const handleAuthExpired = () => {
      setUser(null);
      setMessage("Session expired. Sign in again.");
    };

    const handleAuthRefreshed = () => {
      setMessage("Session refreshed");
    };

    window.addEventListener("auth:expired", handleAuthExpired);
    window.addEventListener("auth:refreshed", handleAuthRefreshed);
    void syncSession();

    return () => {
      window.removeEventListener("auth:expired", handleAuthExpired);
      window.removeEventListener("auth:refreshed", handleAuthRefreshed);
    };
  }, []);

  const updateField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const payload =
        mode === "login"
          ? { identifier: form.identifier, password: form.password }
          : { name: form.name, email: form.email, password: form.password };

      const response = await client.post(
        mode === "login" ? "/auth/login" : "/auth/signup",
        payload,
      );

      setUser(response.data.data);
      setMessage(response.data.message);
    } catch (error) {
      const fallback = mode === "login" ? "Login failed" : "Signup failed";
      const apiMessage = axios.isAxiosError(error)
        ? error.response?.data?.message
        : null;
      setMessage(apiMessage || fallback);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    setMessage("");

    try {
      await client.post("/auth/logout");
      setUser(null);
      setForm(initialForm);
      setMessage("Logged out");
    } finally {
      setBusy(false);
    }
  };

  const refreshSession = async () => {
    setBusy(true);
    setMessage("");

    try {
      const response = await client.get("/auth/me");
      setUser(response.data.data);
      setMessage(response.data.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <span className="eyebrow">{headerText}</span>
          <h1>Refresh-based JWT auth in a small resume-ready app</h1>
          <p>
            The backend rotates access and refresh cookies, while the frontend
            retries protected requests automatically when the access token is
            expired.
          </p>
          <ul className="highlight-list">
            {appHighlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="panel auth-panel">
          {loading ? (
            <div className="status-card">Loading session...</div>
          ) : user ? (
            <div className="dashboard">
              <div className="status-card success">
                Signed in as {user.name}
              </div>
              <div className="detail-grid">
                <div>
                  <span>Mongo user id</span>
                  <strong>{user._id}</strong>
                </div>
                <div>
                  <span>Email</span>
                  <strong>{user.email}</strong>
                </div>
              </div>
              <div className="button-row">
                <button type="button" onClick={refreshSession} disabled={busy}>
                  Check session
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={logout}
                  disabled={busy}
                >
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="auth-form">
              <div className="mode-switch">
                <button
                  type="button"
                  className={mode === "login" ? "active" : ""}
                  onClick={() => {
                    setMode("login");
                    setMessage("");
                  }}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={mode === "signup" ? "active" : ""}
                  onClick={() => {
                    setMode("signup");
                    setMessage("");
                  }}
                >
                  Sign up
                </button>
              </div>

              {mode === "signup" ? (
                <label>
                  Name
                  <input
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Your name"
                    required
                  />
                </label>
              ) : null}

              {mode === "login" ? (
                <label>
                  Email or name
                  <input
                    value={form.identifier}
                    onChange={(event) =>
                      updateField("identifier", event.target.value)
                    }
                    placeholder="name or email"
                    required
                  />
                </label>
              ) : (
                <label>
                  Email
                  <input
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="you@example.com"
                    type="email"
                    required
                  />
                </label>
              )}

              <label>
                Password
                <input
                  value={form.password}
                  onChange={(event) =>
                    updateField("password", event.target.value)
                  }
                  placeholder="Minimum 8 characters"
                  type="password"
                  minLength={8}
                  required
                />
              </label>

              <button type="submit" disabled={busy}>
                {busy
                  ? "Working..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>
          )}

          {message ? <p className="message">{message}</p> : null}
        </div>
      </section>
    </main>
  );
}

export default App;
