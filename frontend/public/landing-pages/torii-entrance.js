/* Original Nexus entrance scene; separate from the preserved Kage renderer. */
(() => {
  const channel = new URLSearchParams(location.search).get("channel");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const send = (type) => parent.postMessage({ type, channel }, "*");
  let entering = false,
    completing = false,
    start = 0,
    raf = 0,
    renderer,
    scene,
    camera,
    petals,
    disposed = false;
  const enterButton = document.getElementById("enter");
  const complete = () => {
    if (completing || disposed) return;
    completing = true;
    document.body.classList.add("leaving");
    setTimeout(() => send("nexus:gate-entered"), reduced ? 0 : 750);
  };
  const enter = () => {
    if (entering) return;
    entering = true;
    start = performance.now();
    enterButton.disabled = true;
    document.getElementById("status").textContent = "Đang bước vào Torii…";
    send("nexus:gate-opening");
    document.body.classList.add("entering");
    // Finish the transition even if WebGL stops delivering frames.
    setTimeout(complete, reduced ? 100 : renderer ? 3600 : 650);
  };
  enterButton.addEventListener("click", enter);
  document.getElementById("skip").addEventListener("click", () => {
    if (entering) return;
    entering = true;
    send("nexus:gate-opening");
    complete();
  });
  document.getElementById("world").addEventListener("click", enter);
  try {
    const T = THREE;
    renderer = new T.WebGLRenderer({
      canvas: document.getElementById("world"),
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    scene = new T.Scene();
    scene.background = new T.Color(0x05080d);
    scene.fog = new T.FogExp2(0x080e17, 0.035);
    camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
    scene.add(new T.HemisphereLight(0xcbd3ed, 0x17141c, 0.85));
    const key = new T.DirectionalLight(0xffc4b0, 2.0);
    key.position.set(-5, 8, 8);
    scene.add(key);
    const rim = new T.DirectionalLight(0x708abf, 1.3);
    rim.position.set(4, 7, -4);
    scene.add(rim);
    const red = new T.MeshStandardMaterial({
      color: 0x9b231e,
      roughness: 0.58,
      metalness: 0.22,
    });
    const black = new T.MeshStandardMaterial({
      color: 0x111820,
      roughness: 0.6,
    });
    const stone = new T.MeshStandardMaterial({
      color: 0x252d35,
      roughness: 0.35,
      metalness: 0.25,
    });
    const gate = new T.Group();
    scene.add(gate);
    function box(w, h, d, x, y, z, material = red) {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      gate.add(mesh);
      return mesh;
    }
    for (const x of [-3.05, 3.05]) {
      const post = new T.Mesh(
        new T.CylinderGeometry(0.23, 0.34, 5.65, 20),
        red,
      );
      post.position.set(x, 2.82, 0);
      post.rotation.z = x > 0 ? -0.025 : 0.025;
      gate.add(post);
      box(0.79, 0.25, 0.8, x, 0.12, 0, stone);
      box(0.49, 1.05, 0.5, x, 0.72, 0, black);
    }
    box(7.2, 0.27, 0.38, 0, 4.25, 0);
    box(0.23, 1.0, 0.28, 0, 4.85, 0);
    function lintel(material, y, thickness) {
      const s = new T.Shape();
      s.moveTo(-4.2, y + 0.25);
      s.quadraticCurveTo(0, y - 0.38, 4.2, y + 0.25);
      s.lineTo(4.35, y + 0.25 + thickness);
      s.quadraticCurveTo(0, y - 0.38 + thickness, -4.35, y + 0.25 + thickness);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, {
        depth: 0.62,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      });
      const m = new T.Mesh(g, material);
      m.position.z = -0.31;
      gate.add(m);
    }
    lintel(red, 5.35, 0.27);
    lintel(black, 5.65, 0.24);
    box(0.65, 0.85, 0.16, 0, 4.95, 0.27, black);
    const ground = new T.Mesh(
      new T.PlaneGeometry(130, 130),
      new T.MeshStandardMaterial({
        color: 0x080e13,
        roughness: 0.28,
        metalness: 0.5,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    scene.add(ground);
    for (let i = 0; i < 24; i++) {
      const m = new T.Mesh(new T.BoxGeometry(2.5, 0.06, 1.18), stone);
      m.position.set(0, 0.005, 13 - i * 1.4);
      scene.add(m);
    }
    for (const x of [-4, 4])
      for (const z of [2, -5, -12]) {
        box(0.4, 0.65, 0.4, x, 0.35, z, stone);
        box(0.55, 0.13, 0.55, x, 0.73, z, black);
        const glow = new T.Mesh(
          new T.BoxGeometry(0.25, 0.3, 0.25),
          new T.MeshBasicMaterial({ color: 0xffc58b }),
        );
        glow.position.set(x, 0.85, z);
        scene.add(glow);
        const light = new T.PointLight(0xff6a3a, 1.6, 8);
        light.position.set(x, 1, z);
        scene.add(light);
      }
    const moon = new T.Mesh(
      new T.SphereGeometry(2.5, 32, 24),
      new T.MeshBasicMaterial({ color: 0x6c303f }),
    );
    moon.position.set(-10, 12, -30);
    scene.add(moon);
    const shape = new T.Shape();
    shape.moveTo(0, -0.15);
    shape.bezierCurveTo(-0.2, -0.04, -0.2, 0.2, -0.04, 0.13);
    shape.lineTo(0, 0.09);
    shape.lineTo(0.04, 0.13);
    shape.bezierCurveTo(0.2, 0.2, 0.2, -0.04, 0, -0.15);
    const count = innerWidth < 600 ? 130 : 220;
    petals = new T.InstancedMesh(
      new T.ShapeGeometry(shape),
      new T.MeshStandardMaterial({
        color: 0xe6a9b8,
        emissive: 0x4f1829,
        emissiveIntensity: 0.45,
        roughness: 0.85,
        side: T.DoubleSide,
      }),
      count,
    );
    petals.instanceMatrix.setUsage(T.DynamicDrawUsage);
    petals.frustumCulled = false;
    scene.add(petals);
    const particles = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * 22,
      y: Math.random() * 12,
      z: (Math.random() - 0.5) * 30,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.5,
      size: 0.22 + Math.random() * 0.4,
    }));
    const dummy = new T.Object3D();
    let baseZ = 16;
    let pointerX = 0,
      pointerY = 0;
    function resize() {
      const w = innerWidth,
        h = innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      baseZ = camera.aspect < 0.7 ? 27 : 16;
      renderer.setSize(w, h);
      if (!entering) camera.position.set(0, 2.8, baseZ);
    }
    resize();
    addEventListener("resize", resize);
    addEventListener(
      "pointermove",
      (e) => {
        pointerX = (e.clientX / innerWidth - 0.5) * 0.7;
        pointerY = (e.clientY / innerHeight - 0.5) * 0.2;
      },
      { passive: true },
    );
    function render(time) {
      if (disposed) return;
      if (entering && reduced) return;
      const t = reduced ? 2 : time * 0.001;
      let progress = 0;
      if (entering) {
        progress = Math.min(1, (time - start) / 3100);
        const ease = progress * progress * (3 - 2 * progress);
        camera.position.set(
          Math.sin(progress * Math.PI) * 0.12,
          2.8 - ease * 0.25,
          baseZ + (-9 - baseZ) * ease,
        );
        camera.lookAt(0, 2.8, -18);
        if (camera.position.z <= -0.5) gate.visible = false;
        if (progress === 1) {
          complete();
          return;
        }
      } else {
        camera.position.x += (pointerX - camera.position.x) * 0.025;
        camera.position.y += (2.8 + pointerY - camera.position.y) * 0.025;
        camera.lookAt(0, 3.0, 0);
      }
      particles.forEach((p, i) => {
        const burst = entering ? progress * 7 : 0;
        dummy.position.set(
          p.x + Math.sin(t * 0.45 + p.phase) * (1.0 + burst * 0.25),
          (((p.y - t * p.speed * (1 + burst)) % 12) + 12) % 12,
          p.z + Math.sin(t * 0.25 + p.phase) * 2 + burst,
        );
        dummy.rotation.set(
          t * p.speed + p.phase,
          t * 0.4 + p.phase,
          t * 0.6 + p.phase,
        );
        dummy.scale.setScalar(p.size);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    }
    raf = requestAnimationFrame(render);
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      scene.traverse((o) => {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.filter(Boolean).forEach((m) => m.dispose());
      });
      renderer.dispose();
      renderer.forceContextLoss();
    };
    addEventListener("pagehide", dispose, { once: true });
    document.getElementById("world").addEventListener(
      "webglcontextlost",
      () => {
        document.body.classList.add("no-webgl");
        if (entering) complete();
      },
      { once: true },
    );
  } catch (error) {
    renderer = null;
    document.body.classList.add("no-webgl");
    console.info("Nexus entrance: static fallback available.");
  }
})();
