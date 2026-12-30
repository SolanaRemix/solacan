import { t as ConnectPanel } from "./connect-panel-DHML4odk.mjs";
import { d as useSession, f as useWallet, o as short, t as Shell } from "./shell-yMLXXPCX.mjs";
import { a as usePortfolio, r as PortfolioSummary } from "./use-portfolio-fWYLSosY.mjs";
import { S as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-BEbcw-l5.js
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const wallet = useSession((s) => s.wallet);
	const walletName = useSession((s) => s.walletName);
	const manual = useSession((s) => s.manualAddress);
	const setManual = useSession((s) => s.setManualAddress);
	const { disconnect } = useWallet();
	const address = manual ?? wallet;
	const scan = usePortfolio(address);
	const mode = manual ? "Read-only address" : walletName ? `Connected ${walletName}` : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "kicker",
			children: "SOLSCAN"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "mt-2 max-w-xl text-3xl font-semibold leading-tight",
			children: "Your Solana portfolio. One connection."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 max-w-xl text-sm leading-relaxed text-muted",
			children: "Connect a wallet and SOLSCAN discovers the assets, prices, and risks. Missing data stays unknown. This is not the Solscan block explorer."
		}),
		address && mode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 flex items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "min-w-0 text-sm text-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-xs uppercase tracking-wide text-cyan",
					children: mode
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block truncate font-mono",
					children: short(address, 6, 6)
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "btn btn-ghost shrink-0",
				onClick: () => {
					if (manual) setManual(null);
					else disconnect();
				},
				children: "Disconnect"
			})]
		}) : null,
		address ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PortfolioSummary, {
			report: scan.report,
			phase: scan.phase,
			error: scan.error,
			onRefresh: scan.refresh,
			compact: true
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectPanel, {})
	] });
}
export { Home as component };
