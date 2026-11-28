
import { check, sleep } from "k6";
import http from "k6/http";

const BASE_URL = (
  __ENV.BASE_URL || "http://127.0.0.1:3000"
).replace(/\/$/, "");

const TARGET_PATHS = (
  __ENV.PATHS || "/healthz,/"
)
  .split(",")
  .map((path) => path.trim())
  .filter(Boolean);

export const options = {
  scenarios: {
    controlled_smoke: {
      executor: "ramping-vus",
      startVUs: 1,
      stages: [
        { duration: "20s", target: 5 },
        { duration: "40s", target: 5 },
        { duration: "20s", target: 0 },
      ],
      gracefulRampDown: "10s",
    },
  },

  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<1500"],
  },
};

export default function () {
  for (const path of TARGET_PATHS) {
    const response = http.get(
      `${BASE_URL}${path}`,
      {
        redirects: 3,
        tags: { endpoint: path },
      }
    );

    check(response, {
      [`${path} returns successful HTTP response`]: (r) =>
        r.status >= 200 && r.status < 400,

      [`${path} has a response body`]: (r) =>
        Boolean(r.body && r.body.length > 0),
    });
  }

  sleep(1);
}
