import { useEffect, useRef, useState } from "react";
import { day, initial, type State } from "./data";
const key = "velora-v1";
class CloudError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
async function request(action: string, payload: object = {}) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok)
    throw new CloudError(
      result.message || "Session expired. Reload to continue.",
      response.status,
    );
  return result;
}
function announce() {
  if ("BroadcastChannel" in window) {
    const bus = new BroadcastChannel("velora-session");
    bus.postMessage("changed");
    bus.close();
  }
  location.replace(location.pathname);
}
export async function authenticate(
  signup: boolean,
  email: string,
  password: string,
) {
  const result = await request(signup ? "signup" : "signin", {
    email,
    password,
  });
  if (result.signedIn) announce();
  return !!result.confirmation;
}
export function useWorkspace() {
  const [state, set] = useState<State | null>(null);
  const [email, identify] = useState("");
  const [issue, warn] = useState("");
  const [saving, busy] = useState(false);
  const [conflict, block] = useState(false);
  const owner = useRef("");
  const revision = useRef(0);
  const pending = useRef<State | null>(null);
  const writing = useRef(false);
  const epoch = useRef(0);
  useEffect(() => {
    let alive = true,
      reading = false;
    function local() {
      try {
        const saved = localStorage.getItem(key);
        set(saved ? JSON.parse(saved) : initial(day()));
      } catch {
        warn("Local storage unavailable. Demo edits may be lost.");
        set(initial(day()));
      }
    }
    async function load(first = false) {
      if (
        reading ||
        (!first &&
          (!owner.current ||
            pending.current ||
            document.hidden ||
            document.querySelector("dialog[open]")))
      )
        return;
      reading = true;
      const before = epoch.current;
      try {
        const data = await request("load");
        if (!alive || epoch.current !== before) return;
        if (!first && data.owner !== owner.current) {
          location.reload();
          return;
        }
        if (!data.owner) {
          local();
          return;
        }
        if (!first && document.querySelector("dialog[open]")) return;
        owner.current = data.owner;
        identify(data.email);
        warn("");
        if (first || revision.current !== data.revision) {
          revision.current = data.revision;
          set(
            data.workspace ?? {
              name: "My workspace",
              goal: 175000,
              demo: false,
              deals: [],
              tasks: [],
            },
          );
        }
      } catch (e) {
        if (!alive || epoch.current !== before) return;
        if (e instanceof CloudError && e.status === 401) {
          location.reload();
          return;
        }
        if (first) {
          local();
          warn(
            "Cloud unavailable. You are using the local demo. Reload to reconnect.",
          );
        } else warn("Could not refresh. Retrying automatically.");
      } finally {
        reading = false;
      }
    }
    void load(true);
    const refresh = () => void load();
    const timer = setInterval(refresh, 15000);
    const beforeLeave = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel("velora-session")
        : null;
    if (channel) channel.onmessage = () => location.reload();
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", restore);
    window.addEventListener("beforeunload", beforeLeave);
    return () => {
      alive = false;
      channel?.close();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("beforeunload", beforeLeave);
    };
  }, []);
  async function flush() {
    if (writing.current || conflict) return;
    writing.current = true;
    busy(true);
    try {
      while (pending.current) {
        const snapshot = pending.current;
        const data = await request("save", {
          owner: owner.current,
          workspace: snapshot,
          revision: revision.current,
        });
        revision.current = data.revision;
        if (pending.current === snapshot) pending.current = null;
      }
      warn("");
    } catch (e) {
      if (e instanceof CloudError && [409, 401].includes(e.status)) block(true);
      warn(
        e instanceof CloudError
          ? e.message
          : "Connection interrupted. Your changes are unsaved.",
      );
    } finally {
      writing.current = false;
      busy(false);
    }
  }
  function save(change: Partial<State>) {
    const next = { ...state!, ...change };
    set(next);
    if (!owner.current) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
        warn("");
      } catch {
        warn("Unable to save on this device.");
      }
      return;
    }
    epoch.current++;
    pending.current = next;
    void flush();
  }
  async function logout() {
    if (pending.current) {
      warn("Save your changes or reload the cloud copy before signing out.");
      return;
    }
    try {
      await request("signout");
      announce();
    } catch {
      warn("Could not sign out. Reconnect and try again.");
    }
  }
  function backup() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(state)], { type: "application/json" }),
    );
    a.download = "velora-unsaved.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return {
    state,
    save,
    email,
    issue,
    saving,
    conflict,
    unsaved: !!pending.current,
    retry: flush,
    logout,
    backup,
  };
}
