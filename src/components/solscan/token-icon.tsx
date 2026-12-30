import { useState } from "react";

export function TokenIcon({ src, symbol }: { src: string | null; symbol: string }) {
  const [failed, setFailed] = useState(false);
  const safe = src && src.startsWith("https://") ? src : null;
  if (!safe || failed) {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-ink font-mono text-xs text-cyan">
        {symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 2) || "?"}
      </span>
    );
  }
  return (
    <img
      src={safe}
      alt=""
      width={40}
      height={40}
      referrerPolicy="no-referrer"
      className="size-10 shrink-0 rounded-full border border-line object-cover"
      onError={() => setFailed(true)}
    />
  );
}
