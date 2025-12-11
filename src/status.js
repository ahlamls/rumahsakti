const { POLL_INTERVAL_MS } = require("./config");
const { getEnabledServices } = require("./db");

const fetchFn =
  global.fetch ||
  ((...args) => import("node-fetch").then(({ default: f }) => f(...args)));

const statusCache = new Map();

function defaultStatus() {
  return {
    state: "unknown",
    failCount: 0,
    lastChecked: null,
    durationMs: null,
    message: "pending",
  };
}

function getStatus(serviceId) {
  return statusCache.get(serviceId) || defaultStatus();
}

function clearStatus(serviceId) {
  statusCache.delete(Number(serviceId));
}

function applyStatus(serviceId, updater) {
  const prev = getStatus(serviceId);
  const next = updater(prev);
  statusCache.set(serviceId, next);
}

async function evaluateService(service) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), service.timeout_ms);
  const start = Date.now();
  let status = defaultStatus();

  const prev = getStatus(service.id);
  let failCount = prev.failCount || 0;

  try {
    const res = await fetchFn(service.url, { signal: controller.signal });
    const duration = Date.now() - start;
    clearTimeout(timeout);

    let ok = res.status === service.expected_code;
    let bodyText = "";
    if (ok && service.expected_response) {
      bodyText = await res.text();
      if (service.match_type === "exact") {
        ok = bodyText === service.expected_response;
      } else if (service.match_type === "substring") {
        ok = bodyText.includes(service.expected_response);
      } else if (service.match_type === "regex") {
        const regex = new RegExp(service.expected_response);
        ok = regex.test(bodyText);
      }
    }

    const slow = duration > service.slow_threshold_ms;
    if (!ok || slow) {
      failCount += 1;
      status.state = failCount >= 5 ? "down" : "warn";
      status.message = ok
        ? `slow (${duration}ms > ${service.slow_threshold_ms}ms)`
        : `bad response (expected ${service.expected_code}${
            service.expected_response ? ` & match ${service.match_type}` : ""
          })`;
      status.durationMs = duration;
    } else {
      failCount = 0;
      status.state = "up";
      status.message = `ok (${duration}ms)`;
      status.durationMs = duration;
    }
  } catch (err) {
    clearTimeout(timeout);
    failCount += 1;
    status.state = failCount >= 5 ? "down" : "warn";
    status.message =
      err.name === "AbortError" ? "timeout" : `error: ${err.message}`;
    status.durationMs = service.timeout_ms;
  }

  status.failCount = failCount;
  status.lastChecked = new Date().toISOString();
  applyStatus(service.id, () => status);
}

async function runChecks() {
  try {
    const services = await getEnabledServices();
    await Promise.all(services.map((service) => evaluateService(service)));
  } catch (err) {
    console.error("Check error", err);
  }
}

function startScheduler() {
  runChecks();
  return setInterval(runChecks, POLL_INTERVAL_MS);
}

module.exports = {
  defaultStatus,
  getStatus,
  clearStatus,
  runChecks,
  startScheduler,
};
