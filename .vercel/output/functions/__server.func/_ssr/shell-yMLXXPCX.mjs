import { s as __toESM } from "../_runtime.mjs";
import { Jt as require_react, S as require_jsx_runtime, f as useRouterState, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Radar, i as Search, o as House, r as Settings, s as Hexagon, t as Wallet } from "../_libs/lucide-react.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/shell-yMLXXPCX.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
function short(value, lead = 4, tail = 4) {
	if (value.length <= lead + tail + 1) return value;
	return `${value.slice(0, lead)}…${value.slice(-tail)}`;
}
function sol(lamports) {
	return (lamports / 1e9).toFixed(4);
}
function usd(value) {
	if (value == null) return "Unknown";
	if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
	if (value >= 1e3) return `$${Math.round(value).toLocaleString()}`;
	return `$${value.toFixed(2)}`;
}
function when(unix) {
	if (!unix) return "Unknown time";
	return (/* @__PURE__ */ new Date(unix * 1e3)).toLocaleString();
}
function ago(iso) {
	const delta = Date.now() - new Date(iso).getTime();
	const mins = Math.max(0, Math.round(delta / 6e4));
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.round(mins / 60);
	if (hours < 48) return `${hours}h ago`;
	return `${Math.round(hours / 24)}d ago`;
}
function money(value) {
	if (value == null || !Number.isFinite(value)) return "—";
	const abs = Math.abs(value);
	const sign = value < 0 ? "-" : "";
	if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
	if (abs >= 1e4) return `${sign}$${Math.round(abs).toLocaleString()}`;
	if (abs >= 1) return `${sign}$${abs.toFixed(2)}`;
	return `${sign}$${abs.toFixed(2)}`;
}
function unitPrice(value) {
	if (value == null || !Number.isFinite(value)) return "UNPRICED";
	if (value === 0) return "$0";
	if (value >= 1e3) return `$${value.toLocaleString(void 0, { maximumFractionDigits: 2 })}`;
	if (value >= 1) return `$${value.toFixed(2)}`;
	if (value >= .01) return `$${value.toFixed(4)}`;
	return `$${value.toPrecision(3)}`;
}
function signedPct(value) {
	if (value == null || !Number.isFinite(value)) return "—";
	return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}
function looksLikeAddress(value) {
	return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value.trim());
}
var useSession = create()(persist((set) => ({
	wallet: null,
	walletName: null,
	manualAddress: null,
	history: [],
	setWallet: (wallet, walletName) => set((state) => ({
		wallet,
		walletName,
		manualAddress: wallet ? null : state.manualAddress
	})),
	setManualAddress: (manualAddress) => set({ manualAddress }),
	remember: (item) => set((state) => ({ history: [item, ...state.history.filter((row) => row.address !== item.address)].slice(0, 12) })),
	clearHistory: () => set({ history: [] })
}), {
	name: "solscan.v1",
	skipHydration: true
}));
function listProviders() {
	if (typeof window === "undefined") return [];
	const w = window;
	const out = [];
	const phantom = w.phantom?.solana?.connect ? w.phantom.solana : w.solana?.isPhantom ? w.solana : null;
	if (phantom?.connect) out.push({
		name: "Phantom",
		provider: phantom
	});
	if (w.solflare?.connect) out.push({
		name: "Solflare",
		provider: w.solflare
	});
	if (w.backpack?.connect) out.push({
		name: "Backpack",
		provider: w.backpack
	});
	if (!out.length && w.solana?.connect) out.push({
		name: "Injected wallet",
		provider: w.solana
	});
	return out;
}
function mobileWalletLinks() {
	if (typeof window === "undefined") return [];
	const url = encodeURIComponent(window.location.href);
	const ref = encodeURIComponent(window.location.origin);
	return [{
		name: "Open in Phantom",
		href: `https://phantom.app/ul/browse/${url}?ref=${ref}`
	}, {
		name: "Open in Solflare",
		href: `https://solflare.com/ul/v1/browse/${url}?ref=${ref}`
	}];
}
function useWallet() {
	const wallet = useSession((s) => s.wallet);
	const walletName = useSession((s) => s.walletName);
	const setWallet = useSession((s) => s.setWallet);
	const [ready, setReady] = (0, import_react.useState)(false);
	const [choices, setChoices] = (0, import_react.useState)([]);
	const [error, setError] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [picking, setPicking] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		useSession.persist.rehydrate();
		setChoices(listProviders().map((item) => item.name));
		setReady(true);
	}, []);
	async function connect(name) {
		setError(null);
		const found = listProviders();
		setChoices(found.map((item) => item.name));
		if (!found.length) {
			setError("No wallet is injected in this browser. Paste a public address for a read-only scan, or open SOLSCAN inside Phantom or Solflare.");
			return;
		}
		if (!name && found.length > 1) {
			setPicking(true);
			return;
		}
		const pick = found.find((item) => item.name === name) ?? found[0];
		setBusy(true);
		setPicking(false);
		try {
			const res = await pick.provider.connect();
			setWallet(res.publicKey.toString(), pick.name);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Wallet connection was rejected.");
		} finally {
			setBusy(false);
		}
	}
	async function disconnect() {
		const found = listProviders();
		try {
			await Promise.all(found.map((item) => item.provider.disconnect?.() ?? Promise.resolve()));
		} catch {}
		setWallet(null, null);
	}
	return {
		ready,
		wallet,
		walletName,
		choices,
		picking,
		error,
		busy,
		connect,
		disconnect,
		provider: listProviders()[0]?.provider ?? null
	};
}
var NAV = [
	{
		to: "/",
		label: "Home",
		icon: House
	},
	{
		to: "/scan",
		label: "Scan",
		icon: Search
	},
	{
		to: "/portfolio",
		label: "Portfolio",
		icon: Wallet
	},
	{
		to: "/radar",
		label: "Radar",
		icon: Radar
	},
	{
		to: "/settings",
		label: "Settings",
		icon: Settings
	}
];
var MORE = [{
	to: "/wallet",
	label: "Wallet forensics",
	icon: Wallet
}, {
	to: "/nft",
	label: "NFT desk",
	icon: Hexagon
}];
function Shell({ children }) {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const { ready, wallet, walletName, busy, connect, disconnect, error } = useWallet();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-dvh bg-void text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pointer-events-none fixed inset-0 -z-10 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute -left-20 top-0 size-72 rounded-full bg-cyan/10 blur-3xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute right-0 top-32 size-64 rounded-full bg-violet/10 blur-3xl" })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-ink/90 px-4 py-5 backdrop-blur-md md:flex",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Brand, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "mt-8 flex flex-col gap-1",
						children: [NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
							to: item.to,
							label: item.label,
							icon: item.icon,
							active: path === item.to
						}, item.to)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 grid gap-1",
							children: [MORE.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
								to: item.to,
								label: item.label,
								icon: item.icon,
								active: path === item.to
							}, item.to)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/admin",
								className: cn("rounded-xl px-3 py-2 text-sm text-muted", path === "/admin" && "bg-panel text-fg"),
								children: "Operator status"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-auto text-xs leading-relaxed text-faint",
						children: "Non-custodial. Unknown is not safe. Scores explain evidence only."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "md:pl-60",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-void/80 px-4 py-3 backdrop-blur-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "md:hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Brand, { compact: true })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ml-auto flex items-center gap-2",
							children: ready && wallet ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "btn btn-ghost px-3",
								onClick: () => void disconnect(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs",
									children: short(wallet, 4, 4)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-faint",
									children: walletName
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-primary",
								disabled: busy,
								onClick: () => void connect(),
								children: busy ? "Waiting…" : "Connect wallet"
							})
						})]
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "px-4 pt-3 text-sm text-amber",
						children: error
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						className: "mx-auto w-full max-w-6xl px-4 py-5 pb-28 md:pb-10",
						children
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
						className: "mx-auto hidden max-w-6xl px-4 pb-8 text-xs leading-relaxed text-faint md:block",
						children: "SOLSCAN is an independent portfolio intelligence engine, not the Solscan block explorer. It never asks for a seed phrase and never moves assets without a signature you approve."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/95 backdrop-blur-md md:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-5",
					children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.to,
						className: cn("flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-xs leading-none", path === item.to ? "text-cyan" : "text-muted"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(item.icon, { className: "size-5" }), item.label]
					}, item.to))
				})
			})
		]
	});
}
function Brand({ compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/",
		className: "flex items-center gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: "/favicon.svg",
			alt: "",
			width: 32,
			height: 32,
			className: "size-8"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("font-semibold tracking-wide", compact ? "text-base" : "text-lg"),
			children: "SOLSCAN"
		})]
	});
}
function NavLink({ to, label, icon: Icon, active }) {
	if (to === "/wallet") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/wallet",
		search: { address: "" },
		className: cn("flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm", active ? "bg-panel text-cyan" : "text-muted"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), label]
	});
	if (to === "/nft") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/nft",
		search: { q: "" },
		className: cn("flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm", active ? "bg-panel text-cyan" : "text-muted"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), label]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		className: cn("flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm", active ? "bg-panel text-cyan" : "text-muted"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), label]
	});
}
export { money as a, sol as c, useSession as d, useWallet as f, mobileWalletLinks as i, unitPrice as l, ago as n, short as o, when as p, looksLikeAddress as r, signedPct as s, Shell as t, usd as u };
