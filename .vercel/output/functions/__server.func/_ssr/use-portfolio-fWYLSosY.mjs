import { s as __toESM } from "../_runtime.mjs";
import { a as money, l as unitPrice, o as short, s as signedPct } from "./shell-yMLXXPCX.mjs";
import { f as scanPortfolio } from "./api-XMhldX3P.mjs";
import { t as Gauge } from "./gauge-BBsOl-R5.mjs";
import { Jt as require_react, S as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/use-portfolio-fWYLSosY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TokenIcon({ src, symbol }) {
	const [failed, setFailed] = (0, import_react.useState)(false);
	const safe = src && src.startsWith("https://") ? src : null;
	if (!safe || failed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "grid size-10 shrink-0 place-items-center rounded-full border border-line bg-ink font-mono text-xs text-cyan",
		children: symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 2) || "?"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: safe,
		alt: "",
		width: 40,
		height: 40,
		referrerPolicy: "no-referrer",
		className: "size-10 shrink-0 rounded-full border border-line object-cover",
		onError: () => setFailed(true)
	});
}
function PortfolioSummary({ report, phase, error, onRefresh, compact }) {
	if (phase === "loading" && !report) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "glass mt-5 p-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker",
				children: "Scanning"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-2 text-xl font-semibold",
				children: "Reading the wallet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: "SOL balance, SPL and Token-2022 accounts, then logos, prices, and the SOLSCAN score. Nothing is signed."
			})
		]
	});
	if ((phase === "error" || report?.ok === false) && !report?.assets.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "glass mt-5 p-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "kicker",
				children: "Scan interrupted"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-2 text-xl font-semibold",
				children: "The portfolio could not be read"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-amber",
				children: error ?? report?.error ?? "RPC or market data failed."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "btn btn-primary mt-4",
				onClick: onRefresh,
				children: "Retry scan"
			})
		]
	});
	if (!report) return null;
	const score = report.portfolioScore;
	const shown = compact ? report.assets.slice(0, 4) : report.assets;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-5 grid gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "glass p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "kicker",
									children: "Portfolio"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 font-mono text-3xl font-semibold",
									children: report.totals.pricedUsd == null ? "—" : money(report.totals.pricedUsd)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-muted",
									children: report.totals.changeReliable ? `24h ${signedPct(report.totals.change24hPct)}` : "24h change withheld until priced coverage is reliable"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm text-muted",
									children: score.classification
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, {
							value: score.value,
							label: score.status === "incomplete" ? "Incomplete" : score.status === "empty" ? "Empty" : "Score"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs text-faint",
						children: [
							"Confidence ",
							Math.round(score.confidence * 100),
							"% · coverage ",
							Math.round(score.coverage * 100),
							"%. A score is not a guarantee."
						]
					}),
					report.assets.some((asset) => asset.valueUsd == null) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-xs text-amber",
						children: [report.assets.filter((asset) => asset.valueUsd == null).length, " assets are UNPRICED. They are excluded from the score and are not treated as safe."]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid grid-cols-3 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
								label: "Assets",
								value: String(report.totals.assetCount)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
								label: "Critical",
								value: String(report.totals.criticalAlerts),
								tone: report.totals.criticalAlerts ? "text-ember" : "text-fg"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
								label: "Review",
								value: String(report.totals.reviewCount),
								tone: report.totals.reviewCount ? "text-amber" : "text-fg"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn btn-ghost",
							onClick: onRefresh,
							children: "Refresh"
						}), compact ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/portfolio",
							className: "btn btn-primary",
							children: "Full portfolio"
						}) : null]
					})
				]
			}),
			score.status === "incomplete" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-2xl border border-amber/40 bg-ink px-3 py-3 text-sm text-amber",
				children: "INCOMPLETE ANALYSIS. Missing evidence is unknown, not safe."
			}) : null,
			compact ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssetList, { assets: shown }) : null,
			compact && report.assets.length > shown.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/portfolio",
				className: "text-sm text-cyan",
				children: [report.assets.length - shown.length, " more assets"]
			}) : null,
			!compact ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalletCard, { report }) : null,
			report.hiddenZeroAccounts > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-faint",
				children: [report.hiddenZeroAccounts, " zero-balance token accounts are hidden. They stay available in wallet forensics. They are not counted as holdings."]
			}) : null,
			report.skippedMints > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-amber",
				children: [report.skippedMints, " additional mints were not scored in this pass so the scan stays bounded."]
			}) : null
		]
	});
}
function PortfolioBrowser({ report }) {
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [page, setPage] = (0, import_react.useState)(0);
	const filtered = (0, import_react.useMemo)(() => {
		return report.assets.filter((asset) => {
			if (filter === "review") return asset.score.value == null || asset.score.value < 75 || asset.alerts.high + asset.alerts.critical + asset.alerts.medium > 0;
			if (filter === "alerts") return asset.alerts.critical + asset.alerts.high > 0;
			if (filter === "nft") return asset.kind === "nft";
			if (filter === "unpriced") return asset.valueUsd == null;
			return true;
		});
	}, [filter, report.assets]);
	const size = 8;
	const pages = Math.max(1, Math.ceil(filtered.length / size));
	const safePage = Math.min(page, pages - 1);
	const slice = filtered.slice(safePage * size, safePage * size + size);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-2 overflow-x-auto pb-2",
				children: [
					["all", "All"],
					["review", "Review"],
					["alerts", "Alerts"],
					["nft", "NFTs"],
					["unpriced", "Unpriced"]
				].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: filter === id ? "btn btn-primary shrink-0" : "btn btn-ghost shrink-0",
					onClick: () => {
						setFilter(id);
						setPage(0);
					},
					children: label
				}, id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssetList, { assets: slice }),
			filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: "Nothing in this filter."
			}) : null,
			pages > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn btn-ghost",
						disabled: safePage === 0,
						onClick: () => setPage(safePage - 1),
						children: "Previous"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono text-xs text-faint",
						children: [
							safePage + 1,
							" / ",
							pages
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "btn btn-ghost",
						disabled: safePage >= pages - 1,
						onClick: () => setPage(safePage + 1),
						children: "Next"
					})
				]
			}) : null
		]
	});
}
function AssetList({ assets }) {
	if (!assets.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted",
		children: "No assets in this view."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: "grid gap-3",
		children: assets.map((asset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/asset",
			search: { mint: asset.mint },
			className: "glass flex gap-3 p-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TokenIcon, {
				src: asset.icon,
				symbol: asset.symbol
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "min-w-0 flex-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate font-semibold",
							children: asset.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "shrink-0 font-mono text-sm",
							children: asset.valueUsd == null ? "UNPRICED" : money(asset.valueUsd)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-0.5 flex items-center justify-between gap-2 text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "truncate",
							children: [
								asset.symbol,
								" · ",
								asset.balanceUi ?? "—"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: asset.price.freshness === "unpriced" ? "UNPRICED" : unitPrice(asset.price.usd) })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mt-2 flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScorePill, { asset }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDot, { asset })]
					})
				]
			})]
		}) }, asset.mint))
	});
}
function ScorePill({ asset }) {
	const value = asset.score.value;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `font-mono text-xs ${value == null ? "text-faint" : value >= 75 ? "text-good" : value >= 50 ? "text-amber" : "text-ember"}`,
		children: [
			value == null ? "INCOMPLETE" : value,
			" · ",
			asset.score.classification
		]
	});
}
function AlertDot({ asset }) {
	if (asset.alerts.critical > 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-xs font-semibold text-ember",
		children: "Critical"
	});
	if (asset.alerts.high > 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-xs font-semibold text-ember",
		children: "Alert"
	});
	if (asset.alerts.medium > 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-xs text-amber",
		children: "Review"
	});
	if (asset.price.freshness === "unpriced") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-xs text-faint",
		children: "Unpriced"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-xs text-faint",
		children: signedPct(asset.price.change24h)
	});
}
function Metric({ label, value, tone = "text-fg" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-line bg-ink/80 px-2 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-xs text-faint",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `font-mono text-lg ${tone}`,
			children: value
		})]
	});
}
function WalletCard({ report }) {
	const wallet = report.wallet;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "card p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-semibold",
				children: "Wallet intelligence"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 break-all font-mono text-xs text-muted",
				children: report.address
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "mt-3 grid gap-2 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						label: "Age estimate",
						value: wallet.ageEstimate
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						label: "Sample",
						value: `${wallet.sampleSize} signatures, ${wallet.failedInSample} failed`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						label: "Concentration",
						value: wallet.concentration
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						label: "Denylist",
						value: wallet.maliciousExposure
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
						label: "Programs",
						value: wallet.programsObserved.length ? wallet.programsObserved.map((item) => short(item, 4, 4)).join(", ") : "None outside the common set in this sample."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-xs leading-relaxed text-faint",
				children: wallet.programNote
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs leading-relaxed text-faint",
				children: wallet.ownershipNote
			})
		]
	});
}
function Row({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
		className: "text-xs text-faint",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
		className: "text-sm text-fg",
		children: value
	})] });
}
function AssetInvestigation({ asset }) {
	const [copied, setCopied] = (0, import_react.useState)(false);
	const actionable = asset.findings.filter((row) => row.severity !== "INFORMATIONAL");
	const notes = asset.findings.filter((row) => row.severity === "INFORMATIONAL");
	async function copyMint() {
		try {
			await navigator.clipboard.writeText(asset.mint);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "glass p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TokenIcon, {
							src: asset.icon,
							symbol: asset.symbol
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "truncate text-2xl font-semibold",
								children: asset.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-muted",
								children: [
									asset.symbol,
									" · ",
									asset.kind === "native" ? "Native SOL" : asset.program
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 font-mono text-3xl",
						children: asset.valueUsd == null ? "UNPRICED" : money(asset.valueUsd)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-sm text-muted",
						children: [
							asset.balanceUi ?? "Balance not in this scan",
							" · ",
							asset.price.freshness === "unpriced" ? "UNPRICED" : unitPrice(asset.price.usd),
							" · ",
							signedPct(asset.price.change24h)
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs text-faint",
						children: [
							"Price source ",
							asset.price.source,
							asset.price.blockId != null ? ` · block ${asset.price.blockId}` : "",
							" · ",
							asset.price.freshness,
							" · ",
							asset.price.observedAt
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex flex-col gap-4 sm:flex-row sm:items-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, {
							value: asset.score.value,
							label: "Score"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-sm text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-base font-semibold text-fg",
									children: asset.score.classification
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									"Confidence ",
									Math.round(asset.score.confidence * 100),
									"%"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									"Data coverage ",
									Math.round(asset.score.coverage * 100),
									"%"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-xs text-faint",
									children: "SOLSCAN score. Not a Jupiter organic score and not a promise of safety."
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold",
						children: "Identity"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 break-all font-mono text-xs",
						children: asset.mint
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap gap-2",
						children: [
							asset.kind !== "native" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn btn-ghost",
								onClick: () => void copyMint(),
								children: copied ? "Copied" : "Copy mint address"
							}) : null,
							asset.kind !== "native" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								className: "btn btn-ghost",
								href: `https://explorer.solana.com/address/${asset.mint}`,
								target: "_blank",
								rel: "noreferrer",
								children: "Solana Explorer"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								className: "btn btn-ghost",
								href: "https://explorer.solana.com/address/So11111111111111111111111111111111111111112",
								target: "_blank",
								rel: "noreferrer",
								children: "Wrapped SOL mint"
							}),
							asset.kind !== "native" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/scan",
								search: { q: asset.mint },
								className: "btn btn-primary",
								children: "Full investigation"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "mt-4 grid gap-2 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Supply",
								value: asset.chain?.supplyUi ?? "UNKNOWN"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Mint authority",
								value: labelAuthority(asset.chain?.mintAuthority)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Freeze authority",
								value: labelAuthority(asset.chain?.freezeAuthority)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Holders",
								value: asset.metadata.holderCount == null ? "UNKNOWN" : asset.metadata.holderCount.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Top-holder share",
								value: asset.metadata.topHoldersPct == null ? "UNKNOWN" : `${asset.metadata.topHoldersPct.toFixed(1)}%`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Reported liquidity",
								value: asset.metadata.liquidityUsd == null ? "UNKNOWN" : money(asset.metadata.liquidityUsd)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Creator wallet",
								value: asset.metadata.devAddress ?? "UNKNOWN"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								label: "Metadata",
								value: `${asset.metadata.status} · ${asset.metadata.source}`
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Score breakdown"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 grid gap-2 sm:grid-cols-2",
					children: asset.score.breakdown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-muted",
							children: row.status === "unknown" || row.score == null ? "UNKNOWN" : row.score
						})]
					}, row.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "card p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold",
						children: "Evidence"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mt-3 grid gap-3",
						children: [actionable.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "text-sm text-muted",
							children: "No elevated findings in the data that was retrieved. Unknown categories stay unknown."
						}) : null, actionable.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "rounded-2xl border border-line px-3 py-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-semibold",
										children: titleFor(row.id)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: row.severity === "LOW" ? "text-xs text-muted" : "text-xs font-semibold text-ember",
										children: row.severity
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm leading-relaxed text-muted",
									children: row.evidence
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-xs text-faint",
									children: [
										row.source,
										" · confidence ",
										Math.round(row.confidence * 100),
										"% · ",
										row.action
									]
								})
							]
						}, row.id))]
					}),
					notes.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-3 grid gap-2",
						children: notes.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "text-xs leading-relaxed text-faint",
							children: row.evidence
						}, row.id))
					}) : null
				]
			})
		]
	});
}
function labelAuthority(value) {
	if (value === void 0) return "UNKNOWN";
	if (value === null) return "Revoked";
	return value;
}
function titleFor(id) {
	return {
		"mint-authority-active": "MINT AUTHORITY ACTIVE",
		"freeze-authority-active": "FREEZE AUTHORITY ACTIVE",
		"holders-extreme": "EXTREME HOLDER CONCENTRATION",
		"holders-high": "EXTREME HOLDER CONCENTRATION",
		"creator-repeat": "SUSPICIOUS CREATOR HISTORY",
		"liquidity-low": "LOW OR UNVERIFIED LIQUIDITY",
		"rug-pattern": "POSSIBLE RUG-PULL PATTERN",
		"wash-pattern": "POTENTIAL WASH TRADING",
		"abnormal-move": "ABNORMAL TRADING ACTIVITY",
		"meta-missing": "UNTRUSTED METADATA",
		"threat-denylist": "KNOWN MALICIOUS WALLET ASSOCIATION",
		"authority-issuer": "ISSUER AUTHORITY"
	}[id] ?? id.replaceAll("-", " ").toUpperCase();
}
var CACHE = /* @__PURE__ */ new Map();
function peekAsset(mint) {
	for (const entry of CACHE.values()) {
		const hit = entry.report.assets.find((asset) => asset.mint === mint);
		if (hit) return hit;
	}
	return null;
}
function usePortfolio(address) {
	const [report, setReport] = (0, import_react.useState)(null);
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [error, setError] = (0, import_react.useState)(null);
	const [tick, setTick] = (0, import_react.useState)(0);
	const force = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (!address) {
			setReport(null);
			setPhase("idle");
			setError(null);
			return;
		}
		const hit = CACHE.get(address);
		if (hit && !force.current && Date.now() - hit.at < 6e4) {
			setReport(hit.report);
			setPhase(hit.report.ok ? "ready" : "error");
			setError(hit.report.ok ? null : hit.report.error ?? "Scan failed");
			return;
		}
		force.current = false;
		let cancel = false;
		setPhase("loading");
		setError(null);
		scanPortfolio({ data: { address } }).then((next) => {
			if (cancel) return;
			CACHE.set(address, {
				at: Date.now(),
				report: next
			});
			setReport(next);
			setPhase(next.ok ? "ready" : "error");
			setError(next.ok ? null : next.error ?? "Scan failed");
		}).catch((err) => {
			if (cancel) return;
			setPhase("error");
			setError(err instanceof Error ? err.message : "Scan failed");
		});
		return () => {
			cancel = true;
		};
	}, [address, tick]);
	return {
		report,
		phase,
		error,
		refresh: () => {
			if (address) CACHE.delete(address);
			force.current = true;
			setTick((value) => value + 1);
		}
	};
}
export { usePortfolio as a, peekAsset as i, PortfolioBrowser as n, PortfolioSummary as r, AssetInvestigation as t };
