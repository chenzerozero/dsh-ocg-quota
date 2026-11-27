/**
 * OCG Quota — browser half.
 *
 * A floating window that monitors the Opencode Go provider's remaining quota
 * (rolling / weekly / monthly). The window is ALWAYS visible, regardless of
 * which provider the current session's selected model belongs to.
 *
 * Default dock: the top-left of the conversation's message area — just
 * BELOW the header row (session title + conversation/trajectory toggle),
 * inset ~12px — re-tracked live as the layout moves (sidebar resize,
 * window resize, header height change). A user drag overrides the dock
 * until reload. On pages without a conversation the window keeps the last
 * docked position (persisted in localStorage), so it never jumps to a
 * viewport corner; before any position has ever been established it rests
 * at the viewport bottom-right.
 *
 * Refresh policy: NO polling. The window loads once when it first appears,
 * and afterwards only when the user clicks 刷新 (Refresh).
 *
 * Hand-authored client bundle: the page's module table loads this file
 * verbatim, so it uses the `__ModuleLoader__.load` envelope with the CommonJS
 * `require` seam, no `import`, no Node APIs, and React elements built with
 * `createElement` (nothing compiles JSX here).
 */

window.__ModuleLoader__.load({
	id: "dsh-ocg-quota",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		var react = null;
		try { react = require("react"); } catch (error) { react = null; }
		var reactDomClient = null;
		try { reactDomClient = require("react-dom/client"); } catch (error) { reactDomClient = null; }
		if (!react || typeof react.createElement !== "function") {
			// No React on this shell: degrade to a no-op plugin rather than
			// killing the factory at materialization.
			exports.apply = function () {};
			exports.inject = ["locale"];
			exports.NS = "ocgQuota";
			return module.exports;
		}
		var createRoot = (function resolveCreateRoot() {
			if (reactDomClient === undefined || reactDomClient === null) return undefined;
			if (typeof reactDomClient.createRoot === "function") return reactDomClient.createRoot;
			var interop = reactDomClient.default;
			return interop !== undefined && interop !== null && typeof interop.createRoot === "function" ? interop.createRoot : undefined;
		})();
		if (typeof createRoot !== "function") {
			exports.apply = function () {};
			exports.inject = ["locale"];
			exports.NS = "ocgQuota";
			return module.exports;
		}

		var h = react.createElement;
		var useState = react.useState;
		var useEffect = react.useEffect;
		var useRef = react.useRef;
		var useCallback = react.useCallback;
		var useMemo = react.useMemo;

		/** Locale namespace for this plugin's dictionary. */
		var NS = "ocgQuota";

		var DICT = {
			zh: {
				title: "Opencode Go 余量",
				pill: "Go 余量 {value}",
				pillPending: "Go 余量 …",
				refresh: "刷新",
				refreshing: "刷新中",
				loading: "正在获取余量…",
				idleHint: "点击「刷新」查看实时余量",
				lastUpdated: "最后更新 {time}",
				rolling: "滚动窗口",
				weekly: "每周额度",
				monthly: "每月额度",
				resetsAt: "重置于 {time}",
				rowStatus: "状态 {status}",
				statAvg: "日均 {value}",
				statProjected: "按现速到重置 {value}",
				statDepletion: "预计耗尽 {date}",
				unitDay: "%/天",
				unitHour: "%/时",
				depleted: "已耗尽",
				noRate: "数据不足",
				afterReset: "{date}（重置后）",
				hintAvg: "本月已用百分比 ÷ 本月已过去时间（按自然月推算窗口起点）",
				hintProjected: "按当前消耗速率推算到重置时的累计用量百分比，可超过 100%",
				hintDepletion: "按当前消耗速率推算的耗尽时刻；若晚于重置时间则以重置为准",
				collapse: "收起",
				provider: "选择提供方",
				providerUnsupported: "{id}（无用量接口）",
				providerNotConfigured: "{id}（未配置 Key）",
				errorNotConfigured: "未检测到该提供方的 API Key，请在「设置 → 模型」里配置",
				errorAuthFailed: "鉴权失败（401/403），请检查 API Key 是否有效",
				errorTimeout: "请求超时，请稍后重试",
				errorNetwork: "网络异常，请稍后重试",
				errorUpstream: "上游服务异常（HTTP {status}），请稍后重试",
				errorUnexpected: "服务返回数据格式异常",
				errorUnknownProvider: "这个提供方已不存在，请重新选择",
				errorUnsupportedProvider: "该提供方没有用量接口，请换一个",
				errorNoProvider: "没有可查询用量的提供方",
				errorUnknown: "获取余量失败，请稍后重试"
			},
			en: {
				title: "Opencode Go Quota",
				pill: "Go quota {value}",
				pillPending: "Go quota …",
				refresh: "Refresh",
				refreshing: "Refreshing",
				loading: "Fetching quota…",
				idleHint: "Click “Refresh” to check the live quota",
				lastUpdated: "Last updated {time}",
				rolling: "Rolling window",
				weekly: "Weekly quota",
				monthly: "Monthly quota",
				resetsAt: "Resets {time}",
				rowStatus: "Status {status}",
				statAvg: "Avg {value}",
				statProjected: "{value} by reset at current rate",
				statDepletion: "Depletes {date}",
				unitDay: "%/day",
				unitHour: "%/hr",
				depleted: "Exhausted",
				noRate: "n/a",
				afterReset: "{date} (after reset)",
				hintAvg: "Used percent ÷ time elapsed this month (window start inferred from the calendar month)",
				hintProjected: "Projected consumed percent at reset if the current burn rate holds; may exceed 100%",
				hintDepletion: "Projected depletion at the current rate; reset takes precedence if it comes first",
				collapse: "Collapse",
				provider: "Choose provider",
				providerUnsupported: "{id} (no usage API)",
				providerNotConfigured: "{id} (key not set)",
				errorNotConfigured: "No API key found for this provider; configure it under Settings → Models",
				errorAuthFailed: "Auth failed (401/403); check the API key",
				errorTimeout: "Request timed out; try again later",
				errorNetwork: "Network error; try again later",
				errorUpstream: "Upstream error (HTTP {status}); try again later",
				errorUnexpected: "Unexpected response shape from the service",
				errorUnknownProvider: "That provider no longer exists; pick another",
				errorUnsupportedProvider: "This provider has no usage API; pick another",
				errorNoProvider: "No provider with a usage API",
				errorUnknown: "Failed to fetch quota; try again later"
			}
		};

		/** `{key}` template interpolation over a translated string. */
		function fill(template, values) {
			if (typeof template !== "string" || template.length === 0) return "";
			return template.replace(/\{([a-zA-Z0-9_]+)\}/g, function (whole, key) {
				return values && values[key] !== undefined ? String(values[key]) : whole;
			});
		}

		/**
		 * Translator bound to this plugin's namespace; the bound function reads
		 * the active locale at call time. Falls back to the zh → en → key
		 * dictionary when the locale service is unavailable or the key is
		 * missing, so a lost dictionary never renders "undefined".
		 */
		function makeTranslator(ctx) {
			var bound = null;
			try {
				var locale = ctx && typeof ctx.get === "function" ? (ctx.get("locale") || ctx.locale) : (ctx && ctx.locale);
				if (locale && typeof locale.bind === "function") bound = locale.bind(NS);
			} catch (error) { bound = null; }
			return function (key, values) {
				var text = "";
				if (bound) { try { text = bound(key); } catch (error) { text = ""; } }
				if (typeof text !== "string" || text.length === 0) {
					text = (DICT.zh && DICT.zh[key]) || (DICT.en && DICT.en[key]) || key;
				}
				return fill(text, values);
			};
		}

		function pad2(n) { return (n < 10 ? "0" : "") + n; }

		function formatClock(value) {
			var d = new Date(value);
			if (isNaN(d.getTime())) return String(value || "");
			return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
		}

		function formatReset(value) {
			var d = new Date(value);
			if (isNaN(d.getTime())) return String(value || "");
			var now = new Date();
			var hm = pad2(d.getHours()) + ":" + pad2(d.getMinutes());
			if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
				return "今天 " + hm;
			}
			if (d.getFullYear() === now.getFullYear()) {
				return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hm;
			}
			return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hm;
		}

		/** Where the chosen provider id is remembered (browser-local). */
		var STORE_KEY = "dsh-ocg-quota.provider";

		function readStoredProvider() {
			try {
				var stored = window.localStorage.getItem(STORE_KEY);
				return typeof stored === "string" && stored.length > 0 ? stored : null;
			} catch (error) {
				return null;
			}
		}

		function storeProvider(id) {
			try {
				if (id === null) window.localStorage.removeItem(STORE_KEY);
				else window.localStorage.setItem(STORE_KEY, id);
			} catch (error) {
				// Private mode: the choice simply does not persist.
			}
		}

		/** The providers the Host offers, plus the id it auto-picks. */
		function useProviders() {
			var [state, setState] = useState({ status: "loading", providers: [], auto: null });
			useEffect(function () {
				var alive = true;
				fetch("/api/ocg-quota/providers", { cache: "no-store" })
					.then(function (res) {
						return res.ok ? res.json() : null;
					})
					.then(function (body) {
						if (!alive) return;
						var list = body && body.ok === true && Array.isArray(body.providers) ? body.providers : [];
						setState({
							status: list.length > 0 ? "ok" : "error",
							providers: list,
							auto: body && typeof body.auto === "string" ? body.auto : null
						});
					})
					.catch(function () {
						if (alive) setState({ status: "error", providers: [], auto: null });
					});
				return function () {
					alive = false;
				};
			}, []);
			return state;
		}

		/**
		 * Manual-only quota fetch against the Host proxy route, for ONE provider
		 * (`null` lets the Host auto-pick). One in-flight request at a time; a
		 * stale response (superseded generation) is dropped so a slow click never
		 * overwrites a newer one.
		 */
		function useQuota(providerId) {
			var [data, setData] = useState({
				status: "idle", usage: null, provider: null, fetchedAt: null, error: null, httpStatus: null
			});
			var genRef = useRef(0);

			var refresh = useCallback(function () {
				// A newer request supersedes an in-flight one (provider switch wins
				// over a slow auto-pick), so no request is ever dropped.
				var gen = ++genRef.current;
				setData({ status: "loading", usage: null, provider: providerId, fetchedAt: null, error: null, httpStatus: null });
				var url = "/api/ocg-quota/usage";
				if (typeof providerId === "string" && providerId.length > 0) {
					url += "?provider=" + encodeURIComponent(providerId);
				}
				fetch(url)
					.then(function (res) {
						return res.json()
							.then(function (body) { return { http: res.status, body: body }; })
							.catch(function () { return { http: res.status, body: null }; });
					})
					.then(function (result) {
						if (gen !== genRef.current) return;
						var body = result.body;
						if (body && body.ok === true) {
							setData({
								status: "ok",
								usage: body.usage || null,
								provider: body.provider || providerId || null,
								fetchedAt: body.fetchedAt || null,
								error: null,
								httpStatus: result.http
							});
						} else {
							setData({
								status: "error",
								usage: null,
								provider: body && body.provider ? body.provider : providerId || null,
								fetchedAt: null,
								error: (body && body.error) || "unknown",
								httpStatus: result.http
							});
						}
					})
					.catch(function () {
						if (gen !== genRef.current) return;
						setData({ status: "error", usage: null, provider: providerId, fetchedAt: null, error: "network", httpStatus: null });
					});
			}, [providerId]);

			return { data: data, refresh: refresh };
		}

		/** `percent` from the API is the CONSUMED percentage; show the rest. */
		function formatRemaining(percent) {
			var remaining = 100 - percent;
			if (remaining < 0) remaining = 0;
			if (remaining > 100) remaining = 100;
			var rounded = Math.round(remaining * 10) / 10;
			return (rounded % 1 === 0 ? String(Math.round(rounded)) : String(rounded)) + "%";
		}

		function barColor(remaining) {
			if (remaining <= 10) return "var(--dsw-alias-state-error-primary, #e06456)";
			if (remaining <= 30) return "var(--dsw-alias-state-warning-primary, #d19a3d)";
			return "var(--dsw-alias-state-success-primary, #58a86b)";
		}

		var HOUR_MS = 3600000;

		/**
		 * Recover a window's start from its reset time. The usage API returns
		 * only `percent` + `resetsAt`, so the elapsed part of the window has to
		 * be inferred from the known window lengths: rolling = 5h, weekly = 7d,
		 * monthly = one calendar month (the plan's renewal date).
		 */
		function windowStart(key, resetTime) {
			var d = new Date(resetTime);
			if (key === "rolling") return new Date(d.getTime() - 5 * HOUR_MS);
			if (key === "weekly") return new Date(d.getTime() - 7 * 24 * HOUR_MS);
			var month = new Date(d.getTime());
			month.setMonth(month.getMonth() - 1);
			return month;
		}

		/**
		 * Three derived numbers for one quota window, all based on the single
		 * fact the API gives us — consumed `percent` and `resetsAt`:
		 *
		 *   avg       — actual burn rate over the elapsed part of the window.
		 *   projected — consumed percent AT reset if the current rate holds.
		 *               Deliberately not clamped to 100: exceeding it is the
		 *               useful signal.
		 *   depletion — projected Date the remaining quota reaches 0, or the
		 *               string "exhausted" when percent already hit 100.
		 *
		 * Rolling is a 5-hour window, so rates are per hour; weekly and monthly
		 * are per day. `now` is the fetch timestamp, not render time, so the
		 * numbers stay consistent with the percent they came from.
		 */
		function deriveWindow(key, value, now) {
			var perHourUnit = key === "rolling";
			var out = { avg: null, projected: null, depletion: null, perHour: perHourUnit };
			if (!value || typeof value !== "object") return out;
			var percent = value.percent;
			if (typeof percent !== "number" || !isFinite(percent)) return out;
			var resetTime = value.resetsAt ? new Date(value.resetsAt).getTime() : NaN;
			if (!isFinite(resetTime)) return out;

			var used = Math.max(0, percent);
			var remaining = Math.max(0, 100 - percent);
			var scale = perHourUnit ? 1 : 24;

			if (remaining <= 0) out.depletion = "exhausted";

			// Actual rate: consumed percent over the elapsed slice of the window.
			var start = windowStart(key, resetTime);
			var windowHours = (resetTime - start.getTime()) / HOUR_MS;
			var elapsed = (now - start.getTime()) / HOUR_MS;
			if (isFinite(elapsed) && elapsed > 0.05) {
				if (isFinite(windowHours) && elapsed > windowHours) elapsed = windowHours;
				var avg = (used / elapsed) * scale;
				if (isFinite(avg)) out.avg = avg;

				// Stretch what has been used so far across the whole window:
				// used% × (window length / elapsed time). This is the consumed
				// percentage we would land on at reset at the current pace, and
				// it is intentionally allowed to go above 100%.
				var projected = used * (windowHours / elapsed);
				if (isFinite(projected)) out.projected = projected;

				if (used > 0 && remaining > 0) {
					out.depletion = new Date(now + (remaining / (used / elapsed)) * HOUR_MS);
				}
			}
			return out;
		}

		function formatRate(value, perHour, t) {
			if (value === null || !isFinite(value)) return t("noRate");
			var rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
			return String(rounded) + (perHour ? t("unitHour") : t("unitDay"));
		}

		/** Projected consumption is a plain percent and may legitimately exceed 100. */
		function formatPercent(value, t) {
			if (value === null || !isFinite(value)) return t("noRate");
			var rounded = value >= 1000 ? Math.round(value) : Math.round(value * 10) / 10;
			return (rounded % 1 === 0 ? String(Math.round(rounded)) : String(rounded)) + "%";
		}

		function formatDepletion(value, resetTime, t) {
			if (value === "exhausted") return t("depleted");
			if (value === null || !(value instanceof Date) || isNaN(value.getTime())) return t("noRate");
			var text = formatReset(value);
			return value.getTime() > resetTime ? t("afterReset", { date: text }) : text;
		}

		/**
		 * Locate the conversation dock anchor via stable DOM hooks (the shell's
		 * CSS-module class names are build-hashed, so only `data-*` attributes
		 * are addressable): the message scrollport's top and its `data-phase`
		 * root's left. Returns null when there is no visible conversation —
		 * the caller then keeps the last known dock instead of moving the
		 * window to a viewport corner.
		 *
		 * Hidden / zero-size elements are rejected. An unmounted conversation
		 * panel can linger in the DOM with a 0x0 rect; treating that as an
		 * anchor would pin the window at the viewport origin.
		 */
		function findDockAnchor() {
			try {
				function visibleRect(el) {
					if (!el || typeof el.getBoundingClientRect !== "function") return null;
					var rect = el.getBoundingClientRect();
					if (!rect || rect.width <= 0 || rect.height <= 0) return null;
					if (typeof getComputedStyle === "function") {
						var cs = getComputedStyle(el);
						if (cs && (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0")) return null;
					}
					return rect;
				}

				// 1. Conversation: horizontal from the panel's left edge,
				//    vertical from the message scrollport (below the header).
				var scroll = document.querySelector("[data-conversation-scroll]");
				var scrollRect = visibleRect(scroll);
				if (scrollRect) {
					var node = scroll;
					var root = null;
					while (node && node.nodeType === 1 && node !== document.body) {
						if (node.hasAttribute("data-phase")) { root = node; break; }
						node = node.parentElement;
					}
					var rootRect = visibleRect(root || scroll);
					if (rootRect) {
						return { el: scroll, top: scrollRect.top, left: rootRect.left };
					}
				}

				return null;
			} catch (error) {
				return null;
			}
		}

		// Remember the last real dock so pages without a message area — and a
		// reload while on such a page — keep the window where it was instead
		// of jumping to a viewport corner. This is the reusable "current
		// position" fallback: whatever the window was last docked at is used
		// whenever no anchor can be resolved.
		var DOCK_KEY = "dsh-ocg-quota.dock";
		function readSavedDock() {
			try {
				if (typeof localStorage === "undefined") return null;
				var raw = localStorage.getItem(DOCK_KEY);
				if (!raw) return null;
				var value = JSON.parse(raw);
				if (!value || typeof value.top !== "number" || typeof value.left !== "number") return null;
				if (!isFinite(value.top) || !isFinite(value.left)) return null;
				// A saved dock from a larger window must not land off-screen.
				var maxTop = typeof window !== "undefined" ? Math.max(0, window.innerHeight - 80) : value.top;
				var maxLeft = typeof window !== "undefined" ? Math.max(0, window.innerWidth - 320) : value.left;
				return {
					top: Math.max(0, Math.min(value.top, maxTop)),
					left: Math.max(0, Math.min(value.left, maxLeft))
				};
			} catch (error) {
				return null;
			}
		}
		function saveDock(dock) {
			try {
				if (typeof localStorage === "undefined") return;
				localStorage.setItem(DOCK_KEY, JSON.stringify(dock));
			} catch (error) {}
		}

		function errorText(t, code, httpStatus) {
			switch (code) {
				case "not-configured": return t("errorNotConfigured");
				case "auth-failed": return t("errorAuthFailed");
				case "timeout": return t("errorTimeout");
				case "network": return t("errorNetwork");
				case "upstream": return t("errorUpstream", { status: httpStatus == null ? "?" : String(httpStatus) });
				case "unexpected-shape": return t("errorUnexpected");
				case "unknown-provider": return t("errorUnknownProvider");
				case "unsupported-provider": return t("errorUnsupportedProvider");
				case "no-provider": return t("errorNoProvider");
				default: return t("errorUnknown");
			}
		}

		var ROWS = [
			{ key: "rolling", label: "rolling" },
			{ key: "weekly", label: "weekly" },
			{ key: "monthly", label: "monthly" }
		];

		var UsageRows = function (props) {
			var t = props.t;
			var usage = props.usage || {};
			// Use the fetch timestamp as "now": the percent and resetsAt in this
			// response are a snapshot taken at that moment, so all derived rates
			// must be measured from it (not from render time).
			var now = typeof props.now === "number" ? props.now : Date.now();
			return h("div", { className: "ocgq-rows" },
				ROWS.map(function (row) {
					var value = usage[row.key];
					var okRow = value && typeof value === "object";
					var hasPercent = okRow && typeof value.percent === "number" && isFinite(value.percent);
					var remaining = hasPercent ? Math.max(0, Math.min(100, 100 - value.percent)) : null;
					var meta = [];
					if (okRow && value.resetsAt) meta.push(t("resetsAt", { time: formatReset(value.resetsAt) }));
					if (okRow && value.status && value.status !== "ok") meta.push(t("rowStatus", { status: value.status }));

					// Only the monthly line carries the derived metrics; the
					// rolling/weekly rows keep their original compact display.
					var resetTime = okRow && value.resetsAt ? new Date(value.resetsAt).getTime() : NaN;
					var derived = row.key === "monthly" && hasPercent && isFinite(resetTime)
						? deriveWindow(row.key, value, now)
						: null;
					var stats = derived
						? h("div", { className: "ocgq-stats" },
							h("span", { title: t("hintAvg") }, t("statAvg", { value: formatRate(derived.avg, derived.perHour, t) })),
							h("span", { title: t("hintProjected") }, t("statProjected", { value: formatPercent(derived.projected, t) })),
							h("span", { className: "ocgq-stats-deplete", title: t("hintDepletion") },
								t("statDepletion", { date: formatDepletion(derived.depletion, resetTime, t) }))
						)
						: null;

					return h("div", { key: row.key, className: "ocgq-row" },
						h("div", { className: "ocgq-row-top" },
							h("span", { className: "ocgq-row-label" }, t(row.label)),
							h("span", {
								className: "ocgq-row-value",
								style: hasPercent
									? { color: barColor(remaining) }
									: { color: "var(--dsw-alias-label-tertiary, #7d7d85)" }
							}, hasPercent ? formatRemaining(value.percent) : "—")
						),
						h("div", { className: "ocgq-bar" },
							hasPercent
								? h("div", {
									className: "ocgq-bar-fill",
									style: { width: remaining + "%", background: barColor(remaining) }
								})
								: null
						),
						h("div", { className: "ocgq-row-meta" }, meta.length ? meta.join("  ·  ") : "\u00A0"),
						stats
					);
				})
			);
		};

		var QuotaPanel = function (props) {
			var t = props.t;
			var providerList = useProviders();
			var [picked, setPicked] = useState(readStoredProvider);
			var known = providerList.providers.map(function (entry) { return entry.id; });
			// An explicit pick wins while it still exists; otherwise the Host's
			// auto-pick (null lets the Host decide, which also covers the first
			// paint before /providers has answered).
			var chosen = picked !== null && known.indexOf(picked) >= 0 ? picked : null;
			var effective = chosen !== null ? chosen : providerList.auto;
			var quota = useQuota(effective);
			var data = quota.data;
			var [collapsed, setCollapsed] = useState(false);
			var panelRef = useRef(null);
			var posRef = useRef(null); // { top, left } | null → dragged position wins over any dock
			var anchorRef = useRef(readSavedDock()); // last known dock (saved); reused when no anchor exists
			var dragOffset = useRef(null);
			var dragStart = useRef(null); // pointer position at drag start
			var dragMoved = useRef(false); // true once the pointer travels > 4px
			var [, forceRender] = useState(0);

			// The window is always visible: load once on mount, then again
			// whenever the chosen provider changes. Every other update requires
			// a click on 刷新 — no polling.
			useEffect(function () {
				quota.refresh();
			}, [quota.refresh]);

			// Re-resolve the conversation dock from DOM data hooks. 500ms poll
			// catches mount/unmount, ResizeObserver + window resize catch moves.
			// When no conversation exists the last known dock is kept (never
			// reset to a viewport corner). A user drag wins until reload.
			useEffect(function () {
				var disposed = false;
				var lastEl = null;
				var ro = null;
				var raf = null;
				var lastRect = null;

				function schedule() {
					if (raf !== null) return;
					raf = requestAnimationFrame(function () { raf = null; measure(); });
				}
				function measure() {
					if (disposed) return;
					var anchor = findDockAnchor();
					var el = anchor ? anchor.el : null;
					if (el !== lastEl) {
						if (ro) { try { ro.disconnect(); } catch (error) {} ro = null; }
						lastEl = el;
						if (el && typeof ResizeObserver === "function") {
							try {
								ro = new ResizeObserver(schedule);
								ro.observe(el);
							} catch (error) { ro = null; }
						}
					}
					if (!anchor) {
						// Keep the last dock. Clearing it here is what made the
						// window fly to a corner on pages without a message area.
						lastRect = null;
						return;
					}
					var top = anchor.top;
					var left = anchor.left;
					if (lastRect && lastRect.top === top && lastRect.left === left) return;
					lastRect = { top: top, left: left };
					var prev = anchorRef.current;
					if (!prev || prev.top !== top || prev.left !== left) {
						anchorRef.current = { top: top, left: left };
						saveDock(anchorRef.current);
						forceRender(function (n) { return n + 1; });
					}
				}
				var timer = setInterval(schedule, 500);
				window.addEventListener("resize", schedule);
				measure();
				return function () {
					disposed = true;
					clearInterval(timer);
					window.removeEventListener("resize", schedule);
					if (raf !== null) cancelAnimationFrame(raf);
					if (ro) { try { ro.disconnect(); } catch (error) {} }
					anchorRef.current = null;
				};
			}, []);

			// Shared by the expanded panel's header and the collapsed pill
			// wrapper: drag starts after a 4px travel so plain clicks (pill →
			// expand) are never swallowed by the drag machinery.
			function onPointerDown(e) {
				if (e.button !== 0) return;
				var rect = e.currentTarget.getBoundingClientRect();
				dragOffset.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
				dragStart.current = { x: e.clientX, y: e.clientY };
				dragMoved.current = false;
				try { e.currentTarget.setPointerCapture(e.pointerId); } catch (error) {}
			}
			function onPointerMove(e) {
				if (!dragOffset.current) return;
				if (!dragMoved.current) {
					var start = dragStart.current;
					if (start && Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 4) return;
					dragMoved.current = true;
				}
				var rect = e.currentTarget.getBoundingClientRect();
				var top = e.clientY - dragOffset.current.dy;
				var left = e.clientX - dragOffset.current.dx;
				top = Math.max(0, Math.min(top, window.innerHeight - rect.height));
				left = Math.max(0, Math.min(left, window.innerWidth - rect.width));
				if (top !== rect.top || left !== rect.left) {
					posRef.current = { top: top, left: left };
					forceRender(function (n) { return n + 1; });
				}
			}
			function onPointerUp() {
				dragOffset.current = null;
			}

			var pos = posRef.current;
			var anchor = anchorRef.current;
			var dockStyle = pos
				? { position: "fixed", top: pos.top, left: pos.left, zIndex: 2147483000 }
				: anchor
					? { position: "fixed", top: anchor.top + 10, left: anchor.left + 12, zIndex: 2147483000 }
					: { position: "fixed", bottom: 20, right: 20, zIndex: 2147483000 };

			if (collapsed) {
				var pillText = t("pillPending");
				var monthly = data.status === "ok" && data.usage ? data.usage.monthly : undefined;
				if (monthly && typeof monthly === "object" &&
					typeof monthly.percent === "number" && isFinite(monthly.percent)) {
					pillText = t("pill", { value: formatRemaining(monthly.percent) });
				}
				return h("div", {
					style: dockStyle,
					onPointerDown: onPointerDown,
					onPointerMove: onPointerMove,
					onPointerUp: onPointerUp,
					onPointerCancel: onPointerUp,
					onClick: function () {
						if (dragMoved.current) { dragMoved.current = false; return; }
						setCollapsed(false);
					}
				},
					h("button", { className: "ocgq-pill" },
						h("span", { className: "ocgq-dot" }),
						pillText)
				);
			}

			var body;
			if (data.status === "loading") {
				body = h("div", { className: "ocgq-center" },
					h("span", { className: "ocgq-spin" }),
					t("loading")
				);
			} else if (data.status === "error") {
				body = h("div", { className: "ocgq-center" },
					h("div", { className: "ocgq-error" }, errorText(t, data.error, data.httpStatus)),
					h("button", { className: "ocgq-refresh", onClick: quota.refresh }, t("refresh"))
				);
			} else if (data.status === "ok") {
				var fetchedMs = data.fetchedAt ? new Date(data.fetchedAt).getTime() : NaN;
				body = h(UsageRows, {
					t: t,
					usage: data.usage,
					now: isFinite(fetchedMs) ? fetchedMs : Date.now()
				});
			} else {
				body = h("div", { className: "ocgq-center" }, t("idleHint"));
			}

			// Provider picker: only worth showing when there is a real choice.
			var providerBar = providerList.providers.length > 1
				? h("div", { className: "ocgq-provbar" },
					h("select", {
						className: "ocgq-select",
						value: effective === null ? "" : effective,
						title: t("provider"),
						"aria-label": t("provider"),
						onChange: function (event) {
							var next = event.target.value;
							setPicked(next.length > 0 ? next : null);
							storeProvider(next.length > 0 ? next : null);
						},
						onPointerDown: function (event) { event.stopPropagation(); }
					},
						providerList.providers.map(function (entry) {
							var label = entry.supported === false
								? t("providerUnsupported", { id: entry.id })
								: entry.configured === false
									? t("providerNotConfigured", { id: entry.id })
									: entry.id;
							return h("option", { key: entry.id, value: entry.id }, label);
						})
					)
				)
				: null;

			return h("div", { ref: panelRef, className: "ocgq-panel", style: dockStyle },
				h("div", {
					className: "ocgq-header",
					onPointerDown: onPointerDown,
					onPointerMove: onPointerMove,
					onPointerUp: onPointerUp,
					onPointerCancel: onPointerUp
				},
					h("span", { className: "ocgq-dot" }),
					h("span", { className: "ocgq-title" }, t("title")),
					h("span", { style: { flex: 1 } }),
					h("button", {
						className: "ocgq-icon-btn",
						title: t("collapse"),
						"aria-label": t("collapse"),
						onClick: function () { setCollapsed(true); },
						onPointerDown: function (e) { e.stopPropagation(); }
					}, "—")
				),
				providerBar,
				body,
				h("div", { className: "ocgq-footer" },
					h("span", { className: "ocgq-updated" },
						data.fetchedAt ? t("lastUpdated", { time: formatClock(data.fetchedAt) }) : "\u00A0"
					),
					h("button", {
						className: "ocgq-refresh",
						onClick: quota.refresh,
						disabled: data.status === "loading"
					},
						data.status === "loading" ? h("span", { className: "ocgq-spin ocgq-spin-sm" }) : null,
						data.status === "loading" ? t("refreshing") : t("refresh"))
				)
			);
		};

		var QuotaApp = function (props) {
			var t = useMemo(function () { return makeTranslator(props.ctx); }, [props.ctx]);
			return h(QuotaPanel, { t: t });
		};

		var CSS = [
			".ocgq-panel{width:300px;max-width:calc(100vw - 32px);display:flex;flex-direction:column;border-radius:14px;border:1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.14));background:var(--dsw-elevation-prominent, #232329);color:var(--dsw-alias-label-primary, #ececf1);box-shadow:0 12px 32px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.35);font-family:var(--dsw-font-family, system-ui, -apple-system, 'Segoe UI', sans-serif);font-size:13px;line-height:20px;overflow:hidden;user-select:none}",
			".ocgq-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.14));background:var(--dsw-elevation-prominent, #232329);color:var(--dsw-alias-label-primary, #ececf1);box-shadow:0 8px 24px rgba(0,0,0,0.4);font-size:12px;font-weight:600;cursor:grab;touch-action:none;user-select:none;font-family:inherit}",
			".ocgq-pill:active{cursor:grabbing}",
			".ocgq-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-success-primary, #58a86b);flex:none}",
			".ocgq-header{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 12px;cursor:grab;touch-action:none}",
			".ocgq-header:active{cursor:grabbing}",
			".ocgq-provbar{display:flex;align-items:center;gap:8px;padding:0 12px 8px}",
			".ocgq-select{flex:1 1 auto;min-width:0;padding:3px 6px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.14));background:var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,0.06));color:var(--dsw-alias-label-primary, #ececf1);font-family:inherit;font-size:12px;line-height:18px;cursor:pointer}",
			".ocgq-select:focus{outline:none;border-color:var(--dsw-alias-border-l2, rgba(255,255,255,0.3))}",
			".ocgq-select option{background-color:var(--dsw-alias-bg-overlay, #2a2a31);color:var(--dsw-alias-label-primary, #ececf1)}",
			".ocgq-title{font-weight:600;font-size:13px;white-space:nowrap}",
			".ocgq-icon-btn{flex:none;width:22px;height:22px;border-radius:6px;border:none;background:transparent;color:var(--dsw-alias-label-secondary, #a0a0a8);font-size:14px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}",
			".ocgq-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,0.08));color:var(--dsw-alias-label-primary, #ececf1)}",
			".ocgq-rows{padding:4px 0 6px}",
			".ocgq-row{padding:6px 12px 2px}",
			".ocgq-row-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
			".ocgq-row-label{color:var(--dsw-alias-label-secondary, #a0a0a8);font-size:12px}",
			".ocgq-row-value{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}",
			".ocgq-bar{height:6px;border-radius:3px;background:rgba(255,255,255,0.08);overflow:hidden;margin:4px 0 3px}",
			".ocgq-bar-fill{height:100%;border-radius:3px;transition:width .25s ease}",
			".ocgq-row-meta{color:var(--dsw-alias-label-tertiary, #7d7d85);font-size:11px;min-height:16px}",
			".ocgq-stats{display:flex;flex-wrap:wrap;gap:1px 14px;padding:1px 0 5px;color:var(--dsw-alias-label-secondary, #a0a0a8);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}",
			".ocgq-stats span{cursor:help}",
			".ocgq-stats-deplete{flex-basis:100%;color:var(--dsw-alias-label-tertiary, #7d7d85)}",
			".ocgq-center{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 14px 20px;color:var(--dsw-alias-label-secondary, #a0a0a8);font-size:12px;text-align:center}",
			".ocgq-error{color:var(--dsw-alias-state-error-primary, #e06456)}",
			".ocgq-spin{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,0.2);border-top-color:var(--dsw-alias-label-primary, #ececf1);animation:ocgq-spin .8s linear infinite;display:inline-block}",
			".ocgq-spin-sm{width:11px;height:11px;border-width:2px}",
			"@keyframes ocgq-spin{to{transform:rotate(360deg)}}",
			".ocgq-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.10));margin-top:4px}",
			".ocgq-updated{color:var(--dsw-alias-label-tertiary, #7d7d85);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
			".ocgq-refresh{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:64px;padding:4px 14px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.18));background:var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,0.06));color:var(--dsw-alias-label-primary, #ececf1);font-size:12px;font-weight:600;cursor:pointer;font-family:inherit}",
			".ocgq-refresh:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,0.12))}",
			".ocgq-refresh:disabled{opacity:0.55;cursor:default}"
		].join("\n");

		/**
		 * The app's current light/dark scheme, probed from the theme token the
		 * shell keeps on :root. A native `<select>` popup follows `color-scheme`
		 * rather than inherited colors, so the panel must state it explicitly.
		 */
		function currentColorScheme() {
			function luminance(raw) {
				var hex = /^#([0-9a-f]{6})$/i.exec(raw);
				if (hex !== null) {
					var value = parseInt(hex[1], 16);
					return 0.2126 * ((value >> 16) & 255) + 0.7152 * ((value >> 8) & 255) + 0.0722 * (value & 255);
				}
				var rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(raw);
				if (rgb !== null) {
					return 0.2126 * Number(rgb[1]) + 0.7152 * Number(rgb[2]) + 0.0722 * Number(rgb[3]);
				}
				return null;
			}
			try {
				var raw = String(getComputedStyle(document.documentElement).getPropertyValue("--dsw-alias-bg-base") || "").trim();
				var value = luminance(raw);
				if (value !== null) return value > 128 ? "light" : "dark";
			} catch (error) {
				// Fall through to the dark default.
			}
			return "dark";
		}

		function apply(ctx) {
			// Register the zh/en dictionary; the bound translator reads the
			// active locale at call time, so locale switches apply live.
			ctx.effect(function () {
				try {
					var locale = typeof ctx.get === "function" ? (ctx.get("locale") || ctx.locale) : ctx.locale;
					if (locale && typeof locale.register === "function") {
						var dispose = locale.register(NS, DICT);
						return typeof dispose === "function" ? dispose : undefined;
					}
				} catch (error) {}
			}, "ocg-quota: dictionary");

			// Inject this plugin's styles; remove on dispose. The scheme rule themes
			// the native select popup, which ignores inherited colors.
			ctx.effect(function () {
				if (typeof document === "undefined") return;
				var style = document.createElement("style");
				style.id = "dsh-ocg-quota-style";
				function restyle() {
					style.textContent = CSS + "\n.ocgq-select{color-scheme:" + currentColorScheme() + "}";
				}
				restyle();
				(document.head || document.documentElement).appendChild(style);
				var off = null;
				try {
					off = ctx.on("theme/change", restyle);
				} catch (error) {
					off = null;
				}
				return function () {
					if (typeof off === "function") { try { off(); } catch (error) {} }
					if (style.parentNode) style.parentNode.removeChild(style);
				};
			}, "ocg-quota: styles");

			// Mount the floating window in its own React root, appended to
			// document.body so it never contends with the shell's reconciler.
			ctx.effect(function () {
				if (typeof document === "undefined" || !document.body) return;
				var container = document.createElement("div");
				container.id = "dsh-ocg-quota-root";
				document.body.appendChild(container);
				var root = createRoot(container);
				root.render(h(QuotaApp, { ctx: ctx }));
				return function () {
					try { root.unmount(); } catch (error) {}
					if (container.parentNode) container.parentNode.removeChild(container);
				};
			}, "ocg-quota: mount");
		}

		exports.apply = apply;
		exports.inject = ["locale"];
		exports.NS = NS;
		return module.exports;
	}
});
