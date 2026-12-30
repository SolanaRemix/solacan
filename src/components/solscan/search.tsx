import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

export function SearchForm({
  initial = "",
  to = "/scan",
  placeholder,
  param = "q",
}: {
  initial?: string;
  to?: "/scan" | "/wallet" | "/nft";
  placeholder: string;
  param?: "q" | "address";
}) {
  const navigate = useNavigate();
  const [value, setValue] = useState(initial);
  useEffect(() => setValue(initial), [initial]);

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim();
        if (!next) return;
        if (to === "/wallet") navigate({ to: "/wallet", search: { address: next } });
        else if (to === "/nft") navigate({ to: "/nft", search: { q: next } });
        else navigate({ to: "/scan", search: param === "address" ? { q: next } : { q: next } });
      }}
    >
      <label className="sr-only" htmlFor="solscan-q">
        {placeholder}
      </label>
      <input
        id="solscan-q"
        className="field"
        value={value}
        placeholder={placeholder}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => setValue(event.target.value)}
      />
      <button className="btn btn-primary shrink-0" type="submit">
        <Search className="size-4" />
        Scan
      </button>
    </form>
  );
}
