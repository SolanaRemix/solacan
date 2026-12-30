import { S as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/gauge-BBsOl-R5.js
var import_jsx_runtime = require_jsx_runtime();
function Gauge({ value, label, pending }) {
	const shown = value ?? 0;
	const radius = 42;
	const circ = 2 * Math.PI * radius;
	const dash = value == null ? 0 : shown / 100 * circ;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative grid size-40 place-items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 100 100",
				className: "size-40 -rotate-90",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "50",
					cy: "50",
					r: radius,
					fill: "none",
					stroke: "var(--color-line)",
					strokeWidth: "7"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "50",
					cy: "50",
					r: radius,
					fill: "none",
					stroke: value == null ? "var(--color-faint)" : value >= 75 ? "var(--color-good)" : value >= 50 ? "var(--color-amber)" : "var(--color-ember)",
					strokeWidth: "7",
					strokeLinecap: "round",
					strokeDasharray: `${dash} ${circ}`
				})]
			}),
			pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "sweep pointer-events-none absolute inset-3 rounded-full border border-cyan/40" }) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "font-mono text-3xl font-semibold text-fg",
					children: value == null ? "—" : value
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-6 text-xs leading-tight text-muted",
					children: label
				})]
			})
		]
	});
}
export { Gauge as t };
