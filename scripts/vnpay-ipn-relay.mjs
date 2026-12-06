import { createServer, request } from "node:http";

const publicCallbackPath = "/api/v1/payments/vnpay/ipn";
const backendCallbackPath = "/api/v1/webhooks/vnpay/ipn";
const relayPort = Number(process.argv[2] ?? 8080);
if (!Number.isInteger(relayPort) || relayPort < 1024 || relayPort > 65535) {
  throw new Error("Cổng chuyển tiếp IPN không hợp lệ.");
}

const relay = createServer((incoming, response) => {
  const target = incoming.url ?? "";
  const path = target.split("?", 1)[0];
  response.setHeader("Cache-Control", "no-store");
  if (path !== publicCallbackPath) {
    response.writeHead(404).end();
    return;
  }
  if (incoming.method !== "GET") {
    response.writeHead(405, { Allow: "GET" }).end();
    return;
  }
  if (target.length > 8192 || incoming.headers["transfer-encoding"]
      || Number(incoming.headers["content-length"] ?? 0) !== 0) {
    response.writeHead(400).end();
    return;
  }

  const query = target.slice(publicCallbackPath.length);
  const upstream = request({
    hostname: "127.0.0.1", port: 8184, path: backendCallbackPath + query, method: "GET",
    headers: { Accept: "application/json" },
    timeout: 6500,
  }, result => {
    response.writeHead(result.statusCode ?? 502, {
      "Content-Type": result.headers["content-type"] ?? "application/json",
    });
    // Keep callback evidence without logging the query string or its signature.
    let acknowledgement = "";
    result.setEncoding("utf8");
    result.on("data", chunk => {
      acknowledgement = (acknowledgement + chunk).slice(0, 512);
    });
    result.on("end", () => {
      const params = new URLSearchParams(query);
      const reference = params.get("vnp_TxnRef") ?? "";
      const code = /"RspCode"\s*:\s*"(\d{2})"/.exec(acknowledgement)?.[1] ?? "unknown";
      console.log(JSON.stringify({
        at: new Date().toISOString(),
        reference: /^[a-f0-9]{32}$/.test(reference) ? reference : null,
        signed: /^[a-f0-9]{128}$/i.test(params.get("vnp_SecureHash") ?? ""),
        acknowledgement: code,
      }));
    });
    result.pipe(response);
  });
  upstream.on("timeout", () => upstream.destroy());
  upstream.on("error", () => {
    if (response.headersSent) response.destroy();
    else response.writeHead(502).end();
  });
  response.on("close", () => upstream.destroy());
  upstream.end();
});

relay.requestTimeout = 10000;
relay.headersTimeout = 8000;
relay.listen(relayPort, "127.0.0.1", () => {
  console.log(`Torii chuyển tiếp IPN VNPAY tại 127.0.0.1:${relayPort}.`);
});
