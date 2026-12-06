/* Host boundary only: the authored renderer lives in kage-nexus.html. */
(() => {
  const channel = new URLSearchParams(location.search).get("channel");
  const routes = new Set([
    "/products",
    "/auctions",
    "/login",
    "/login/buyer",
    "/login/seller",
    "/register",
    "/register/buyer",
    "/register/seller",
    "/about",
    "/help",
    "/terms",
    "/policies",
    "/auction-rules",
    "/account",
    "/seller",
    "/staff",
    "/admin",
  ]);
  const send = (payload) => parent.postMessage({ ...payload, channel }, "*");
  const authLinks = Array.from(
    document.querySelectorAll(
      'a[data-nexus-route="/login"], a[data-nexus-route="/register"]',
    ),
  ).map((link) => ({
    link,
    path: link.dataset.nexusRoute,
    html: link.innerHTML,
  }));
  addEventListener("message", (event) => {
    if (
      event.source !== parent ||
      event.origin !== new URL(location.href).origin
    )
      return;
    const data = event.data;
    if (!data || data.type !== "nexus:session" || data.channel !== channel)
      return;
    const account = data.account;
    if (
      account &&
      !["/account", "/seller", "/staff", "/admin"].includes(account.path)
    )
      return;
    for (const { link, path, html } of authLinks) {
      link.innerHTML = html;
      link.dataset.nexusRoute = account ? account.path : path;
      link.setAttribute("href", account ? account.path : path);
      if (account) {
        const text = link.querySelector("span");
        if (text) text.textContent = "Vào khu vực của tôi";
        else
          link.textContent =
            path === "/login" ? "Tài khoản của tôi ↗" : "Khu vực của tôi ↗";
      }
    }
  });
  send({ type: "nexus:host-ready" });
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target.closest?.("[data-nexus-route], a[href^='/']");
      if (!target) return;
      const path = target.dataset.nexusRoute || target.getAttribute("href");
      if (!path || !routes.has(path)) return;
      event.preventDefault();
      event.stopPropagation();
      send({ type: "nexus:navigate", path });
    },
    true,
  );
  let announced = false;
  const inspect = () => {
    if (document.body.classList.contains("no-webgl")) {
      send({ type: "nexus:status", status: "fallback" });
      return;
    }
    if (
      !announced &&
      document.getElementById("pre")?.classList.contains("done")
    ) {
      announced = true;
      send({ type: "nexus:status", status: "ready" });
    }
  };
  const observer = new MutationObserver(inspect);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  observer.observe(document.getElementById("pre"), {
    attributes: true,
    attributeFilter: ["class"],
  });
  inspect();
  const canvas = document.getElementById("gl");
  canvas?.addEventListener("webglcontextlost", () =>
    send({ type: "nexus:status", status: "fallback" }),
  );
  canvas?.addEventListener("webglcontextrestored", () =>
    send({ type: "nexus:status", status: "ready" }),
  );
  const dispose = () => {
    observer.disconnect();
    const k = window.__kage;
    if (!k || k.fallback) return;
    k.scene?.traverse((object) => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.filter(Boolean).forEach((material) => {
        Object.values(material).forEach((value) => {
          if (value?.isTexture) value.dispose();
        });
        material.dispose();
      });
    });
    k.renderer?.dispose();
    k.renderer?.forceContextLoss();
  };
  addEventListener("pagehide", dispose, { once: true });
})();
