import { useState } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import { supabase } from "./lib/supabase";
import "./Login.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();

    if (!cleanUsername || !password) {
      setError("Please enter your username and password.");
      return;
    }

    if (!/^[a-z0-9._-]{3,24}$/.test(cleanUsername)) {
      setError("Please enter a valid username.");
      return;
    }

    if (!turnstileSiteKey) {
      setError("Login protection is not configured yet. Please contact Production.");
      return;
    }

    if (!captchaToken) {
      setError("Please complete the security check before signing in.");
      return;
    }

    setLoading(true);

    const internalEmail =
      `${cleanUsername}@login.jsreality.invalid`;

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password,
        options: { captchaToken },
      });

      if (error) {
        throw error;
      }

      // App.jsx detects the successful login automatically.
    } catch (err) {
      console.error("Login error:", err);
      setError("Incorrect username or password. Please try again.");
    } finally {
      setLoading(false);
      setCaptchaToken("");
      setCaptchaKey((current) => current + 1);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-background-glow" />

      <div className="login-card">

        <div className="login-brand">
          <div className="login-logo">
            <span />
          </div>

          <h1>JS REALITY</h1>
          <p>THE CIRCLE · SEASON 3</p>
        </div>

        <div className="login-divider" />

        <div className="login-heading">
          <span className="login-eyebrow">
            YOUR CIRCLE AWAITS
          </span>

          <h2>Welcome Back</h2>

          <p>
            Sign in to enter The Circle.
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="login-field">
            <label htmlFor="login-username">
              Username
            </label>

            <input
              id="login-username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">
              Password
            </label>

            <div className="login-password-wrapper">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />

              <button
                type="button"
                className="login-show-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <div className="login-captcha">
            {turnstileSiteKey ? (
              <Turnstile
                key={captchaKey}
                siteKey={turnstileSiteKey}
                onSuccess={(token) => {
                  setCaptchaToken(token);
                  setError("");
                }}
                onExpire={() => setCaptchaToken("")}
                onError={() => {
                  setCaptchaToken("");
                  setError("The security check could not load. Please refresh and try again.");
                }}
                options={{ theme: "dark" }}
              />
            ) : (
              <p className="login-error" role="alert">
                Security check setup is incomplete. Please contact Production.
              </p>
            )}
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading || !captchaToken || !turnstileSiteKey}
          >
            {loading ? "SIGNING IN..." : "ENTER THE CIRCLE"}
          </button>

        </form>

        <div className="login-footer">
          <span className="login-footer-dot" />
          Accounts are created and managed by Production.
        </div>

      </div>

      <div className="login-bottom">
        JS REALITY <span>·</span> THE CIRCLE
      </div>

    </div>
  );
}

export default Login;