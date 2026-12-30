import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/solscan/shell";
import { SearchForm } from "@/components/solscan/search";
import { TokenExperience } from "@/components/solscan/token-report";

type Search = { q: string };

export const Route = createFileRoute("/nft")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    q: typeof search.q === "string" ? search.q.slice(0, 120) : "",
  }),
  component: NftPage,
});

function NftPage() {
  const { q } = Route.useSearch();
  return (
    <Shell>
      <p className="kicker">NFT intelligence</p>
      <h1 className="mt-2 text-2xl font-semibold">Keep, review, or avoid</h1>
      <p className="mt-2 max-w-xl text-sm text-muted">
        Paste an NFT mint. Floor price and royalties are shown only when a provider actually returns them. Nothing is listed for sale.
      </p>
      <div className="mt-4">
        <SearchForm initial={q} to="/nft" placeholder="NFT mint address" />
      </div>
      <div className="mt-4">
        <TokenExperience query={q} mode="nft" />
      </div>
    </Shell>
  );
}
