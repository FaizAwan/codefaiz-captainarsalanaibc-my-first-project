/* =========================================================
   background.js – Three.js animated 3D background for the
   login page. Created once; stop() frees GPU memory when the
   app opens; init() can be called again safely on logout.
   ========================================================= */
const Background = (() => {
  let renderer = null, scene, camera, frameId = null, objects = [], running = false;

  function init() {
    if (running) return;
    const canvas = document.getElementById('bg-canvas');
    if (!canvas || typeof THREE === 'undefined') return;

    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) {
      console.warn('WebGL not available – login still works without the 3D background.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 14;

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 5, 5);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x88aaff, 0.6));

    const colors = [0x60a5fa, 0x34d399, 0xfbbf24, 0xf472b6, 0xa78bfa];
    const bookGeo = new THREE.BoxGeometry(1, 1.4, 0.2);
    const ringGeo = new THREE.TorusGeometry(0.7, 0.18, 12, 32);

    objects = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length], roughness: 0.4, metalness: 0.2,
        transparent: true, opacity: 0.85
      });
      const mesh = new THREE.Mesh(i % 3 === 0 ? ringGeo : bookGeo, mat);
      mesh.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 6);
      mesh.userData = { rx: Math.random() * 0.01, ry: 0.004 + Math.random() * 0.01, fy: Math.random() * Math.PI * 2 };
      scene.add(mesh);
      objects.push(mesh);
    }

    resize();
    window.addEventListener('resize', resize);
    running = true;
    animate();
  }

  function resize() {
    if (!renderer) return;
    const canvas = renderer.domElement;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let t = 0;
  function animate() {
    frameId = requestAnimationFrame(animate);
    t += 0.01;
    objects.forEach(m => {
      m.rotation.x += m.userData.rx;
      m.rotation.y += m.userData.ry;
      m.position.y += Math.sin(t + m.userData.fy) * 0.004;
    });
    renderer.render(scene, camera);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frameId);
    objects.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    objects = [];
    if (renderer) { renderer.dispose(); renderer = null; }
  }

  return { init, stop };
})();