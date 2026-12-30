import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/solscan/shell";
import { SearchForm } from "@/components/solscan/search";
import { TokenExperience } from "@/components/solscan/token-report";

type Search = { q: string };

export const Route = createFileRoute("/scan")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    q: typeof search.q === "string" ? search.q.slice(0, 120) : "",
  }),
  component: ScanPage,
});

function ScanPage() {
  const { q } = Route.useSearch();
  return (
    <Shell>
      <SearchForm initial={q} placeholder="Mint, wallet, signature, or token name" />
      <div className="mt-4">
        <TokenExperience query={q} mode="token" />
      </div>
    </Shell>
  );
}
