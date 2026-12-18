const TOKEN = "token";

export const isSignedIn = () => {
  const token = localStorage.getItem(TOKEN);
  if (!token) return false;

  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return false;
    const normalized = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(normalized));
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

export const signOut = () => {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem("user");
};
