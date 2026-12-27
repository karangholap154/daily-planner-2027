"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;

  return (
    <html lang="en">
      <head>
        <title>Something went wrong · Daymark</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          :root {
            color-scheme: light dark;
            --bg: #edf1f5;
            --card: #ffffff;
            --ink: #10233f;
            --mut: #56657a;
            --line: #d9e0e8;
            --acc: #2447c8;
            --on-acc: #ffffff;
            --bad: #b8321a;
            --now: #f2b72e;
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --bg: #000000;
              --card: #111111;
              --ink: #f5f5f5;
              --mut: #a3a3a3;
              --line: #262626;
              --acc: #93aaff;
              --on-acc: #000000;
              --bad: #ff9a84;
            }
          }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            min-height: 100dvh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px 16px;
            background: var(--bg);
            color: var(--ink);
            font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
            font-size: 14px;
            line-height: 1.45;
            -webkit-font-smoothing: antialiased;
          }
          .wrap {
            width: 100%;
            max-width: 460px;
            display: flex;
            flex-direction: column;
            gap: 20px;
          }
          .brand {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            align-self: center;
            color: var(--ink);
            text-decoration: none;
            font-size: 20px;
            font-weight: 700;
            letter-spacing: -0.02em;
          }
          .dot {
            width: 10px;
            height: 10px;
            border-radius: 9999px;
            background: var(--now);
          }
          .card {
            background: var(--card);
            border-radius: 20px;
            padding: 28px;
            display: flex;
            flex-direction: column;
            gap: 18px;
          }
          h1 {
            margin: 0;
            font-size: 24px;
            line-height: 1.15;
            font-weight: 700;
            letter-spacing: -0.02em;
          }
          p {
            margin: 0;
            color: var(--mut);
          }
          .digest {
            background: var(--bg);
            border-radius: 10px;
            padding: 8px 12px;
            font-size: 12.5px;
            color: var(--mut);
          }
          .digest strong {
            color: var(--ink);
            font-weight: 600;
          }
          .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            border-top: 1px solid var(--line);
            padding-top: 16px;
          }
          .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 44px;
            padding: 0 16px;
            border-radius: 12px;
            font-size: 13.5px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: none;
          }
          .btn-primary {
            border: 0;
            background: var(--acc);
            color: var(--on-acc);
          }
          .btn-secondary {
            border: 1px solid var(--mut);
            background: transparent;
            color: var(--ink);
          }
          .btn:focus-visible {
            outline: 2px solid var(--acc);
            outline-offset: 2px;
          }
        `}</style>
      </head>
      <body>
        <main className="wrap">
          <Link href="/" className="brand">
            <span className="dot" aria-hidden="true" />
            <span>Daymark</span>
          </Link>
          <section className="card" role="alert" aria-labelledby="ge-title">
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <h1 id="ge-title">Something went wrong</h1>
              <p>
                Daymark ran into a problem loading the app shell. Your saved
                data is safe — try reloading this page.
              </p>
            </div>
            {digest && (
              <p className="digest">
                Reference code: <strong>{digest}</strong>
              </p>
            )}
            <div className="actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => retry()}
              >
                Try again
              </button>
              <Link href="/" className="btn btn-secondary">
                Back to home
              </Link>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
