import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

export const REPO_URL = "https://github.com/leet-syndicate/claudefriend";

interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
}

const open = (url: string) =>
  invoke("open_github_url", { url }).catch((e: unknown) => console.error("open link", e));

/** The repo link and a grid of everyone GitHub lists as a contributor. */
export function ContributorsSection() {
  const [people, setPeople] = useState<Contributor[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `https://api.github.com/repos/${REPO_URL.split("github.com/")[1]}/contributors?per_page=100`,
    )
      .then((r) =>
        r.ok
          ? (r.json() as Promise<Contributor[]>)
          : Promise.reject(new Error(String(r.status))),
      )
      .then(
        (list) =>
          !cancelled &&
          setPeople(list.filter((p) => p.login && !p.login.endsWith("[bot]"))),
      )
      .catch(() => !cancelled && setPeople([]));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/5 pt-5">
        <div className="min-w-0 text-xs text-white/45">
          <div className="flex items-center gap-2 text-sm text-white">
            <span aria-hidden>{"\uf09b"}</span>GitHub
          </div>
          <div className="mt-1 truncate">{REPO_URL.replace("https://", "")}</div>
        </div>
        <button
          type="button"
          onClick={() => void open(REPO_URL)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none hover:bg-white/10 focus-visible:border-claude"
        >
          <span aria-hidden>{"\uf08e"}</span> Open repository
        </button>
      </div>

      <div className="mt-6 border-t border-white/5 pt-5">
        <h2 className="flex items-center gap-2 text-sm text-white">
          <span aria-hidden className="text-claude">
            {"\uf004"}
          </span>
          Thank you
        </h2>
        <p className="mt-1 text-xs text-white/45">Thank you to all the contributors.</p>
        {people === null && <p className="mt-4 text-xs text-white/35">Loading…</p>}
        {people?.length === 0 && (
          <p className="mt-4 text-xs text-white/35">
            Couldn&apos;t load the contributors right now.
          </p>
        )}
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-4">
          {people?.map((p) => (
            <li key={p.login}>
              <button
                type="button"
                title={p.login}
                onClick={() => void open(p.html_url)}
                className="flex w-full flex-col items-center gap-1.5 rounded-xl p-2 outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <img
                  src={`${p.avatar_url}&s=96`}
                  alt=""
                  draggable={false}
                  className="size-12 rounded-full bg-white/10"
                />
                <span className="w-full truncate text-center text-[11px] text-white/60">
                  {p.login}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
