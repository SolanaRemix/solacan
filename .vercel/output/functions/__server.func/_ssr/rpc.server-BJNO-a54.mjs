// node_modules/.nitro/vite/services/ssr/assets/rpc.server-BJNO-a54.js
var ENDPOINTS = ["https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"];
var cache = /* @__PURE__ */ new Map();
function cached(key, ttlMs, fn) {
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.data);
	return fn().then((data) => {
		cache.set(key, {
			at: Date.now(),
			data
		});
		if (cache.size > 180) {
			const first = cache.keys().next().value;
			if (first) cache.delete(first);
		}
		return data;
	});
}
async function rpc(method, params, timeoutMs = 12e3) {
	const errors = [];
	for (const endpoint of ENDPOINTS) try {
		const res = await fetch(endpoint, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method,
				params
			}),
			signal: AbortSignal.timeout(timeoutMs)
		});
		const json = await res.json();
		if (json.error || !res.ok) {
			errors.push(`${new URL(endpoint).host}: ${json.error?.message ?? `HTTP ${res.status}`}`);
			continue;
		}
		return {
			result: json.result,
			endpoint
		};
	} catch (err) {
		errors.push(`${new URL(endpoint).host}: ${err instanceof Error ? err.message : "failed"}`);
	}
	throw new Error(errors.join(" | ") || "All Solana RPC endpoints failed");
}
async function getAccountInfo(address, encoding = "jsonParsed") {
	const { result, endpoint } = await rpc("getAccountInfo", [address, { encoding }]);
	return {
		slot: result.context?.slot ?? null,
		value: result.value,
		endpoint
	};
}
async function getMultipleAccounts(addresses, encoding = "jsonParsed") {
	if (!addresses.length) return {
		slot: null,
		value: [],
		endpoint: null
	};
	const { result, endpoint } = await rpc("getMultipleAccounts", [addresses, { encoding }]);
	return {
		slot: result.context?.slot ?? null,
		value: result.value,
		endpoint
	};
}
async function getBalance(address) {
	const { result, endpoint } = await rpc("getBalance", [address]);
	return {
		lamports: result.value,
		slot: result.context?.slot ?? null,
		endpoint
	};
}
async function getSignatures(address, limit) {
	const { result, endpoint } = await rpc("getSignaturesForAddress", [address, { limit }]);
	return {
		rows: result ?? [],
		endpoint
	};
}
async function getTokenSupply(mint) {
	const { result, endpoint } = await rpc("getTokenSupply", [mint]);
	return {
		...result.value,
		endpoint
	};
}
function isoNow() {
	return (/* @__PURE__ */ new Date()).toISOString();
}
function isHttpsPublic(raw) {
	let url;
	try {
		url = new URL(raw);
	} catch {
		return null;
	}
	if (url.protocol !== "https:") return null;
	const host = url.hostname.toLowerCase();
	if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) return null;
	if (host.includes(":")) return null;
	const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
	if (m) {
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a === 0 || a === 10 || a === 127 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a >= 224) return null;
	}
	return url;
}
export { getSignatures as a, isoNow as c, getMultipleAccounts as i, rpc as l, getAccountInfo as n, getTokenSupply as o, getBalance as r, isHttpsPublic as s, cached as t };
