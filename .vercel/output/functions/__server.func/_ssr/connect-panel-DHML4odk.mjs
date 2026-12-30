import { s as __toESM } from "../_runtime.mjs";
import { Jt as require_react, S as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { d as useSession, f as useWallet, i as mobileWalletLinks, r as looksLikeAddress } from "./shell-yMLXXPCX.mjs";
// node_modules/.nitro/vite/services/ssr/assets/connect-panel-DHML4odk.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ConnectPanel() {
	const { ready, choices, picking, busy, error, connect } = useWallet();
	const setManualAddress = useSession((s) => s.setManualAddress);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [localError, setLocalError] = (0, import_react.useState)(null);
	const [narrow, setNarrow] = (0, import_react.useState)(false);
	const links = mobileWalletLinks();
	(0, import_react.useEffect)(() => {
		const query = window.matchMedia("(max-width: 767px)");
		const apply = () => setNarrow(query.matches);
		apply();
		query.addEventListener("change", apply);
		return () => query.removeEventListener("change", apply);
	}, []);
	function submitAddress(event) {
		event.preventDefault();
		const next = draft.trim();
		if (!looksLikeAddress(next)) {
			setLocalError("Enter a Solana public address. SOLSCAN will only read it.");
			return;
		}
		setLocalError(null);
		setManualAddress(next);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "glass mt-5 p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: "Connect a wallet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm leading-relaxed text-muted",
				children: "Read-only. SOLSCAN never asks for a seed phrase, never signs unless you later approve a separate transaction, and never moves assets on connect."
			}),
			!ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-muted",
				children: "Checking this browser…"
			}) : null,
			picking || choices.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid gap-2",
				children: choices.map((name) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "btn btn-primary",
					disabled: busy,
					onClick: () => void connect(name),
					children: busy ? "Waiting…" : `Connect ${name}`
				}, name))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "btn btn-primary mt-4 w-full",
				disabled: !ready || busy,
				onClick: () => void connect(),
				children: busy ? "Waiting for approval…" : "Connect wallet"
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-amber",
				children: error
			}) : null,
			narrow && links.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid gap-2 sm:grid-cols-2",
				children: links.map((link) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: link.href,
					className: "btn btn-ghost",
					children: link.name
				}, link.name))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-5",
				onSubmit: submitAddress,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "text-sm text-muted",
						htmlFor: "public-address",
						children: "Or scan a public address"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "public-address",
						className: "field mt-2",
						value: draft,
						autoCapitalize: "off",
						autoCorrect: "off",
						spellCheck: false,
						placeholder: "Public key only",
						onChange: (event) => setDraft(event.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "btn btn-ghost mt-3 w-full",
						children: "Scan this address"
					}),
					localError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-amber",
						children: localError
					}) : null
				]
			})
		]
	});
}
export { ConnectPanel as t };
