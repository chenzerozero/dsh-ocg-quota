// Host half of the ocg-quota plugin.
//
// Registers three GET routes on the connection fetch seat:
//   /api/ocg-quota/health    — liveness probe.
//   /api/ocg-quota/providers — the providers the user can pick in the floating
//                              window, with their credential ref, base URL and
//                              whether a usage endpoint is known.
//   /api/ocg-quota/usage     — proxies ONE provider's usage endpoint
//                              (`?provider=<id>`, omitted = auto pick), keeping
//                              the API key strictly host-side. The key is
//                              resolved through the credentials service, used
//                              only in the outgoing Authorization header, and
//                              never appears in any response body.
//
// Nothing is pinned to one provider any more: `/providers` merges what the live
// settings document declares with a small table of providers whose quota
// endpoint we know (the built-in presets declare no `baseURL`, so the settings
// document alone cannot locate them), and the browser half lets the user choose.

export const name = "ocg-quota";
export const inject = ["connection"];

const BASE_PATH = "/api/ocg-quota";
const USAGE_TIMEOUT_MS = 10_000;
const REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const OCG_BASE_PATTERN = /opencode\.ai\/zen\/go/i;

/**
 * Providers whose quota endpoint we can call. The settings document only tells
 * us which providers exist; for the built-in presets it carries neither a base
 * URL nor a credential ref, so both are recorded here.
 */
const KNOWN_PROVIDERS = {
	"opencode-go": {
		ref: "OPENCODE_API_KEY",
		baseURL: "https://opencode.ai/zen/go",
		usageUrl: "https://opencode.ai/zen/go/v1/usage"
	},
	opencode: {
		ref: "OPENCODE_API_KEY",
		baseURL: "https://opencode.ai/zen",
		usageUrl: "https://opencode.ai/zen/v1/usage"
	}
};

function json(status, body) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json; charset=utf-8" }
	});
}

/** `<base>/usage`, inserting `/v1` unless the base already ends with a version. */
function usageUrlFor(baseURL) {
	const trimmed = String(baseURL).replace(/\/+$/, "");
	return (/\/v\d+$/.test(trimmed) ? trimmed : `${trimmed}/v1`) + "/usage";
}

/** Providers declared by the live settings document, keyed by provider id. */
async function declaredProviders(ctx) {
	const found = new Map();
	const settings = ctx.get("settings");
	if (!settings || typeof settings.describe !== "function") return found;
	let namespaces;
	try {
		namespaces = settings.describe({ redactSecrets: true });
		if (namespaces && typeof namespaces.then === "function") namespaces = await namespaces;
	} catch {
		return found;
	}
	if (!Array.isArray(namespaces)) return found;
	for (const ns of namespaces) {
		const value = ns && typeof ns === "object" ? ns.value : undefined;
		const providers = value && typeof value === "object" ? value.providers : undefined;
		if (!providers || typeof providers !== "object") continue;
		for (const [id, raw] of Object.entries(providers)) {
			if (found.has(id)) continue;
			const known = KNOWN_PROVIDERS[id];
			const baseURL = raw && typeof raw.baseURL === "string" && raw.baseURL.length > 0 ? raw.baseURL : known && known.baseURL;
			const ref = raw && typeof raw.apiKeyEnv === "string" && REF_PATTERN.test(raw.apiKeyEnv) ? raw.apiKeyEnv : known && known.ref;
			found.set(id, { id, baseURL: baseURL || null, ref: ref || null });
		}
	}
	return found;
}

/**
 * The full pickable list: declared providers first, then the known ones the
 * settings document does not mention, each resolved to a usage URL and a
 * credential state.
 */
async function collect(ctx) {
	const found = await declaredProviders(ctx);
	for (const [id, known] of Object.entries(KNOWN_PROVIDERS)) {
		if (!found.has(id)) found.set(id, { id, baseURL: known.baseURL, ref: known.ref });
	}
	const credentials = ctx.get("credentials");
	const out = [];
	for (const entry of found.values()) {
		const known = KNOWN_PROVIDERS[entry.id];
		const usageUrl = known
			? known.usageUrl
			: entry.baseURL && OCG_BASE_PATTERN.test(entry.baseURL)
				? usageUrlFor(entry.baseURL)
				: null;
		let configured = null;
		if (entry.ref && credentials && typeof credentials.describe === "function") {
			try {
				const described = await credentials.describe(entry.ref);
				configured = described ? described.configured === true : false;
			} catch {
				configured = null;
			}
		}
		out.push({
			id: entry.id,
			ref: entry.ref,
			baseURL: entry.baseURL,
			usageUrl,
			supported: usageUrl !== null,
			configured
		});
	}
	out.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
	return out;
}

/** Providers `/usage` prefers when the browser half names none, best first. */
const AUTO_ORDER = ["opencode-go", "opencode"];

/** The provider `/usage` uses when the browser half names none. */
function autoPick(providers) {
	const preferred = (predicate) => {
		for (const id of AUTO_ORDER) {
			const entry = providers.find((candidate) => candidate.id === id && predicate(candidate));
			if (entry !== undefined) return entry;
		}
		return undefined;
	};
	return (
		preferred((entry) => entry.supported && entry.configured === true) ||
		preferred((entry) => entry.supported) ||
		providers.find((entry) => entry.supported && entry.configured === true) ||
		providers.find((entry) => entry.supported) ||
		undefined
	);
}

async function fetchWithTimeout(url, headers, timeoutMs) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		return await fetch(url, { headers, signal: controller.signal });
	} finally {
		clearTimeout(timer);
	}
}

export function apply(ctx) {
	const seat = ctx.get("connection").fetch;

	seat.register({
		path: `${BASE_PATH}/health`,
		methods: ["GET"],
		requestBody: "buffered",
		fetch: async () => json(200, { ok: true, service: name, time: new Date().toISOString() })
	});

	seat.register({
		path: `${BASE_PATH}/providers`,
		methods: ["GET"],
		requestBody: "buffered",
		fetch: async () => {
			try {
				const providers = await collect(ctx);
				const auto = autoPick(providers);
				return json(200, { ok: true, providers, auto: auto === undefined ? null : auto.id });
			} catch {
				return json(200, { ok: false, error: "internal", providers: [], auto: null });
			}
		}
	});

	seat.register({
		path: `${BASE_PATH}/usage`,
		methods: ["GET"],
		requestBody: "buffered",
		fetch: async (request) => {
			try {
				const credentials = ctx.get("credentials");
				const requested = new URL(request.url).searchParams.get("provider");
				const providers = await collect(ctx);

				let chosen;
				if (typeof requested === "string" && requested.length > 0) {
					chosen = providers.find((entry) => entry.id === requested);
					if (chosen === undefined) {
						return json(200, { ok: false, error: "unknown-provider", provider: requested });
					}
				} else {
					chosen = autoPick(providers);
					if (chosen === undefined) return json(200, { ok: false, error: "no-provider" });
				}
				if (chosen.supported !== true || chosen.usageUrl === null) {
					return json(200, { ok: false, error: "unsupported-provider", provider: chosen.id });
				}
				if (chosen.ref === null) {
					return json(200, { ok: false, error: "not-configured", provider: chosen.id, ref: null });
				}

				const described = await credentials.describe(chosen.ref);
				if (!described || described.configured !== true) {
					return json(200, { ok: false, error: "not-configured", provider: chosen.id, ref: chosen.ref });
				}
				const resolved = await credentials.resolve(chosen.ref);
				const key = resolved && resolved.value;
				if (typeof key !== "string" || key.length === 0) {
					return json(200, { ok: false, error: "not-configured", provider: chosen.id, ref: chosen.ref });
				}

				let response;
				try {
					response = await fetchWithTimeout(
						chosen.usageUrl,
						{ authorization: `Bearer ${key}`, accept: "application/json" },
						USAGE_TIMEOUT_MS
					);
				} catch (error) {
					return json(200, {
						ok: false,
						error: error && error.name === "AbortError" ? "timeout" : "network",
						provider: chosen.id
					});
				}

				if (response.status === 401 || response.status === 403) {
					return json(200, { ok: false, error: "auth-failed", provider: chosen.id });
				}
				if (!response.ok) {
					return json(200, { ok: false, error: "upstream", status: response.status, provider: chosen.id });
				}

				let parsed;
				try {
					parsed = await response.json();
				} catch {
					return json(200, { ok: false, error: "unexpected-shape", provider: chosen.id });
				}
				const usage = parsed && typeof parsed === "object" ? parsed.usage : undefined;
				if (!usage || typeof usage !== "object") {
					return json(200, { ok: false, error: "unexpected-shape", provider: chosen.id });
				}
				// `ref` is an environment-variable NAME, not a secret; the
				// resolved key itself never leaves the Host.
				return json(200, {
					ok: true,
					provider: chosen.id,
					ref: chosen.ref,
					usage,
					fetchedAt: new Date().toISOString()
				});
			} catch {
				// Never leak credential material or stack details to the client.
				return json(200, { ok: false, error: "internal" });
			}
		}
	});
}
