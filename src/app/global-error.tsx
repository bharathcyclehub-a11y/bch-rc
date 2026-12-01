"use client";

import { useEffect } from "react";

const RELOAD_GUARD_KEY = "prc_global_err_reload_ts";
const RELOAD_COOLDOWN_MS = 15_000;

function isStaleChunkOrDeploymentError(err: Error | undefined): boolean {
  if (!err) return false;
  const msg = `${err.name ?? ""} ${err.message ?? ""}`.toLowerCase();
  return (
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("loading css chunk") ||
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("failed to load module script") ||
    msg.includes("server action")
  );
}

function reloadFresh() {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("_r", Date.now().toString(36));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app:global-error]", error?.name, error?.message, error?.digest);

    // Auto-recover once when a returning tab hits a stale JS/CSS chunk after a deploy.
    if (isStaleChunkOrDeploymentError(error)) {
      try {
        const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) ?? "0");
        if (!last || Date.now() - last > RELOAD_COOLDOWN_MS) {
          window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
          reloadFresh();
          return;
        }
      } catch {
        // sessionStorage blocked — check URL param guard instead so we never loop
        if (!window.location.search.includes("_r=")) {
          reloadFresh();
          return;
        }
      }
    }
  }, [error]);

  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#faf8f5",
          color: "#141414",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          padding: "24px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#ffffff",
            border: "1px solid #e7e2da",
            borderRadius: "20px",
            padding: "28px 24px",
            textAlign: "center",
            boxShadow: "0 12px 32px rgba(20,20,20,0.06)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#d9232a",
            }}
          >
            Pocket RC Cars
          </p>
          <h1
            style={{
              margin: "10px 0 0",
              fontSize: "24px",
              lineHeight: 1.25,
              fontWeight: 800,
              color: "#141414",
            }}
          >
            Refreshing the store…
          </h1>
          <p
            style={{
              margin: "12px 0 0",
              fontSize: "14px",
              lineHeight: 1.55,
              color: "#525252",
            }}
          >
            We just updated the page. Tap <strong>Reload page</strong> below to
            open the latest version, or message us directly on WhatsApp.
          </p>

          <div
            style={{
              marginTop: "22px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <button
              type="button"
              onClick={() => reloadFresh()}
              style={{
                backgroundColor: "#d9232a",
                color: "#ffffff",
                border: "none",
                borderRadius: "999px",
                padding: "13px 20px",
                fontSize: "15px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  reset();
                } catch {
                  window.location.href = "/";
                }
              }}
              style={{
                backgroundColor: "#ffffff",
                color: "#141414",
                border: "1px solid #d6d0c6",
                borderRadius: "999px",
                padding: "12px 20px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Go to Home
            </button>
            <a
              href="https://wa.me/916362346498?text=Hi%20PRC%20Cars%2C%20I%20need%20help%20placing%20an%20order"
              style={{
                display: "inline-block",
                marginTop: "4px",
                color: "#15803d",
                fontSize: "13px",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Chat on WhatsApp (+91 63623 46498)
            </a>
          </div>
          {error?.digest && (
            <p
              style={{
                marginTop: "16px",
                marginBottom: 0,
                fontSize: "10px",
                color: "#8a8a8a",
                fontFamily: "monospace",
              }}
            >
              ref: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
