import { GoogleLogin } from "@react-oauth/google";

// These VITE_* values are public build-time frontend configuration, never secrets.
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export default function GoogleLoginButton({ onSuccess }: { onSuccess?: () => void }) {
  return (
    <GoogleLogin
      onSuccess={async (response) => {
        const credential = response.credential;
        if (!credential) {
          console.error("Google did not return an ID token");
          return;
        }
        if (!API_URL) {
          console.error("VITE_API_URL is missing. Configure the backend URL in Vercel and redeploy.");
          return;
        }

        try {
          const res = await fetch(`${API_URL}/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential }),
          });
          const body = await res.text();
          let data: { token?: string; user?: unknown; error?: string } = {};
          try {
            data = body ? JSON.parse(body) : {};
          } catch {
            throw new Error(`Authentication server returned invalid JSON (HTTP ${res.status}).`);
          }
          if (!res.ok) throw new Error(data.error || `Login failed (HTTP ${res.status})`);
          if (!data.token || !data.user) throw new Error("Authentication server returned an incomplete response.");

          localStorage.setItem("token", data.token);
          localStorage.setItem("user", JSON.stringify(data.user));
          if (onSuccess) onSuccess();
          else window.location.assign("/game");
        } catch (error) {
          console.error("Login failed:", error);
        }
      }}
      onError={() => console.error("Google sign-in failed")}
    />
  );
}
