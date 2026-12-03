(() => {
  const mount = document.querySelector('#scene');
  const loading = document.querySelector('.loading');
  const errorBox = document.querySelector('.scene-error');
  const yearEl = document.querySelector('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  if (!mount || typeof THREE === 'undefined' || typeof THREE.OrbitControls !== 'function') {
    if (errorBox) errorBox.hidden = false;
    if (loading) loading.classList.add('done');
    return;
  }

  const CONFIG = {
    room: { width: 12, depth: 9, height: 6.5, floorZCenter: -0.5, wallThickness: 0.25 },
    camera: {
      fov: 40,
      near: 0.1,
      far: 80,
      homePosition: new THREE.Vector3(10.4, 8.2, 13.0),
      homeTarget: new THREE.Vector3(0, 1.85, -0.35)
    },
    moods: {
      day: {
        bg: '#ebe8dd',
        fogNear: 18,
        fogFar: 35,
        sunIntensity: 1.55,
        ambientIntensity: 1.02,
        fillIntensity: 2.5,
        windowColor: '#f8ecd4',
        windowIntensity: 0.95,
        pendantIntensity: 3.1,
        stringIntensity: 1.2,
        bulbEmissive: 1.2,
        exposure: 1.1
      },
      evening: {
        bg: '#2c3535',
        fogNear: 14,
        fogFar: 29,
        sunIntensity: 0.28,
        ambientIntensity: 0.56,
        fillIntensity: 1.15,
        windowColor: '#849bae',
        windowIntensity: 0.38,
        pendantIntensity: 5.2,
        stringIntensity: 2.4,
        bulbEmissive: 2.0,
        exposure: 0.96
      }
    }
  };

  function createCanvasTexture(draw, repeats = [1, 1], size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    draw(ctx, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeats[0], repeats[1]);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function createSignTexture(lines, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = opts.width || 1024;
    canvas.height = opts.height || 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = opts.bg || '#f1e6ce';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = opts.edge || '#98785b';
    ctx.lineWidth = 16;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, index) => {
      ctx.fillStyle = index === 0 ? (opts.title || '#31533e') : (opts.sub || '#5e6758');
      ctx.font = index === 0 ? '700 104px Georgia' : '500 36px Arial';
      ctx.fillText(line, canvas.width / 2, canvas.height * (index === 0 ? 0.43 : 0.72));
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMaterials() {
    const mats = {};
    const addMat = (name, color, roughness = 0.85, extra = {}) => {
      mats[name] = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
      return mats[name];
    };

    addMat('wall', '#ece5d6', 0.95);
    addMat('trim', '#f6efe2', 0.85);
    addMat('wood', '#a58363', 0.82);
    addMat('woodLight', '#c7a783', 0.8);
    addMat('floor', '#c6a782', 0.84);
    addMat('floor2', '#cfb18c', 0.84);
    addMat('green', '#5c7756', 0.88);
    addMat('greenLight', '#859c72', 0.9);
    addMat('skyBackdrop', '#dde6d6', 0.96);
    addMat('leaf', '#6f8c65', 0.84);
    addMat('leaf2', '#8aa072', 0.84);
    addMat('pot', '#c18569', 0.86);
    addMat('pot2', '#dac09c', 0.82);
    addMat('chair', '#c3856b', 0.95);
    addMat('chair2', '#cc9077', 0.95);
    addMat('sage', '#84967b', 0.94);
    addMat('linen', '#ede0ca', 0.96);
    addMat('rug', '#e4dccb', 1.0);
    addMat('rugLine', '#c2c4b0', 1.0);
    addMat('black', '#4c4f46', 0.72);
    addMat('brass', '#c49f68', 0.38, { metalness: 0.32 });
    addMat('glass', '#c8e1df', 0.2, { transparent: true, opacity: 0.34 });
    addMat('glassClear', '#d4eae8', 0.18, { transparent: true, opacity: 0.16 });
    addMat('acLed', '#8ee3c8', 0.3, { emissive: '#6ad9b8', emissiveIntensity: 1.4 });
    addMat('bulb', '#fff3cf', 0.35, { emissive: '#ffcf78', emissiveIntensity: 1.2 });
    addMat('shade', '#e7dcc6', 0.88, { side: THREE.DoubleSide });
    addMat('roseFabric', '#cca08f', 1.0);
    addMat('sageFabric', '#8da18b', 1.0);

    // Soft linen-washed limewash wall texture
    const plasterMap = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#ece5d6';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 14000; i++) {
        const shade = Math.random() > 0.5 ? '255,252,244' : '152,140,121';
        const alpha = Math.random() * 0.055;
        ctx.fillStyle = `rgba(${shade},${alpha})`;
        const r = 0.8 + Math.random() * 3.5;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, r * 3.2, r * 1.4, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }, [3, 2]);

    mats.wall.map = plasterMap;
    mats.wall.bumpMap = plasterMap;
    mats.wall.bumpScale = 0.022;
    mats.wall.needsUpdate = true;

    // Soft pale-oak wood grain texture for flooring & warm timber furniture
    const woodFloorMap = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#cbb08d';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) {
        const tone = Math.sin(y * 0.08) * 6 + (Math.random() - 0.5) * 8;
        ctx.fillStyle = tone > 0 ? 'rgba(246,232,210,0.08)' : 'rgba(132,102,72,0.06)';
        ctx.fillRect(0, y, w, 2);
      }
      for (let i = 0; i < 240; i++) {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(138,104,72,0.08)' : 'rgba(248,236,216,0.07)';
        ctx.lineWidth = 0.8 + Math.random() * 1.6;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.33, y + (Math.random() - 0.5) * 10, w * 0.66, y + (Math.random() - 0.5) * 10, w, y);
        ctx.stroke();
      }
    }, [2, 2]);

    mats.floor.map = woodFloorMap;
    mats.floor.bumpMap = woodFloorMap;
    mats.floor.bumpScale = 0.014;
    mats.floor.needsUpdate = true;

    mats.woodLight.map = woodFloorMap;
    mats.woodLight.bumpMap = woodFloorMap;
    mats.woodLight.bumpScale = 0.01;
    mats.woodLight.needsUpdate = true;

    // Plush woven boucle rug texture (soft oatmeal ivory with gentle heathered fiber)
    const rugWeaveMap = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#e6dfd0';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16000; i++) {
        const light = Math.random() > 0.45;
        ctx.fillStyle = light ? 'rgba(255,252,245,0.14)' : 'rgba(156,148,132,0.1)';
        const rx = 1.2 + Math.random() * 2.6;
        const ry = 0.8 + Math.random() * 1.8;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(176,174,154,0.16)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }, [4, 4]);

    mats.rug.map = rugWeaveMap;
    mats.rug.bumpMap = rugWeaveMap;
    mats.rug.bumpScale = 0.032;
    mats.rug.needsUpdate = true;

    // Soft oatmeal chenille / boucle fabric for L-sofa
    const sofaFabricMap = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#e5dac9';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,252,244,0.14)' : 'rgba(150,136,118,0.08)';
        const r = 0.8 + Math.random() * 2.0;
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,250,240,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < w; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(128,114,96,0.07)';
      for (let i = 0; i < h; i += 4) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    }, [3, 3]);

    mats.sofaFabric = new THREE.MeshStandardMaterial({
      color: '#e8dfd1',
      roughness: 1.0,
      map: sofaFabricMap,
      bumpMap: sofaFabricMap,
      bumpScale: 0.024
    });

    // Helper for soothing brushed linen/velvet upholstery textures
    function createSoftUpholsteryMap(baseHex, lightRgba, darkRgba) {
      return createCanvasTexture((ctx, w, h) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 11000; i++) {
          ctx.fillStyle = Math.random() > 0.48 ? lightRgba : darkRgba;
          const rx = 1 + Math.random() * 3.4;
          const ry = 0.7 + Math.random() * 2.0;
          ctx.beginPath();
          ctx.ellipse(Math.random() * w, Math.random() * h, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = lightRgba;
        ctx.lineWidth = 0.9;
        for (let i = 0; i < w; i += 5) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
        }
      }, [3, 3]);
    }

    const sageWeaveMap = createSoftUpholsteryMap('#92a690', 'rgba(224,236,220,0.09)', 'rgba(84,104,82,0.08)');
    mats.sageFabric.map = sageWeaveMap;
    mats.sageFabric.bumpMap = sageWeaveMap;
    mats.sageFabric.bumpScale = 0.018;
    mats.sageFabric.needsUpdate = true;

    const roseWeaveMap = createSoftUpholsteryMap('#cfa392', 'rgba(248,228,218,0.09)', 'rgba(136,92,78,0.08)');
    mats.roseFabric.map = roseWeaveMap;
    mats.roseFabric.bumpMap = roseWeaveMap;
    mats.roseFabric.bumpScale = 0.018;
    mats.roseFabric.needsUpdate = true;

    const linenWeaveMap = createSoftUpholsteryMap('#eee2cf', 'rgba(255,252,246,0.12)', 'rgba(170,154,132,0.07)');
    mats.linen.map = linenWeaveMap;
    mats.linen.bumpMap = linenWeaveMap;
    mats.linen.bumpScale = 0.015;
    mats.linen.needsUpdate = true;

    // Soft velvety dusty-clay / warm blush chenille texture for the sculpted Cloud Sofa
    const cloudFabricMap = createCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = '#c59280';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        const light = Math.random() > 0.48;
        ctx.fillStyle = light ? 'rgba(242,208,194,0.085)' : 'rgba(128,82,66,0.07)';
        const rx = 1.2 + Math.random() * 3.8;
        const ry = 0.8 + Math.random() * 2.2;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(248,220,208,0.06)';
      ctx.lineWidth = 1;
      for (let i = 0; i < w; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
    }, [4, 4]);

    mats.cloudSofa = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.98,
      metalness: 0.0,
      map: cloudFabricMap,
      bumpMap: cloudFabricMap,
      bumpScale: 0.022,
      vertexColors: true
    });

    mats.cloudPiping = new THREE.MeshStandardMaterial({
      color: '#a87867',
      roughness: 0.9,
      metalness: 0.0
    });

    return mats;
  }

  function createPrimitives(mats) {
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sphereGeos = new Map();
    const cylinderGeos = new Map();

    const resolveMat = (mat) => (typeof mat === 'string' ? mats[mat] : mat);

    function box(parent, name, size, pos, material, cast = true, receive = true) {
      const mesh = new THREE.Mesh(unitBoxGeo, resolveMat(material));
      mesh.name = name;
      mesh.scale.set(size[0], size[1], size[2]);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      parent.add(mesh);
      return mesh;
    }

    function sphere(parent, name, size, pos, material, segments = 24, cast = true, receive = true) {
      const rings = Math.max(10, Math.floor(segments * 0.65));
      const key = `${segments}:${rings}`;
      let geo = sphereGeos.get(key);
      if (!geo) {
        geo = new THREE.SphereGeometry(1, segments, rings);
        sphereGeos.set(key, geo);
      }
      const mesh = new THREE.Mesh(geo, resolveMat(material));
      mesh.name = name;
      mesh.scale.set(size[0], size[1], size[2]);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      parent.add(mesh);
      return mesh;
    }

    function cylinder(parent, name, top, bottom, height, pos, material, radial = 18, cast = true, receive = true) {
      const key = `${top}:${bottom}:${height}:${radial}`;
      let geo = cylinderGeos.get(key);
      if (!geo) {
        geo = new THREE.CylinderGeometry(top, bottom, height, radial);
        cylinderGeos.set(key, geo);
      }
      const mesh = new THREE.Mesh(geo, resolveMat(material));
      mesh.name = name;
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      parent.add(mesh);
      return mesh;
    }

    return { box, sphere, cylinder };
  }

  function buildRoomShell(room, p) {
    const shell = new THREE.Group();
    shell.name = 'RoomShell';
    room.add(shell);

    // Main floor: X [-6, 6], Z [-5, 4], top at Y = 0
    p.box(shell, 'Warm wood floor', [12, 0.22, 9], [0, -0.11, -0.5], 'floor', false, true);

    for (let row = 0; row < 12; row++) {
      const z = -4.65 + row * 0.74;
      p.box(shell, 'Floorboard seam', [11.95, 0.01, 0.012], [0, 0.004, z], 'woodLight', false, true);
      const offset = row % 2 ? 0 : -1.4;
      for (let col = -2; col <= 2; col++) {
        p.box(shell, 'Plank join', [0.012, 0.01, 0.72], [col * 2.8 + offset, 0.004, z + 0.36], 'woodLight', false, true);
      }
    }

    // Step-free accessible entrance ramp sloping cleanly downward from floor threshold (z=4, y=0) to ground (z=6.2, y=-0.22)
    const rampGroup = new THREE.Group();
    rampGroup.name = 'EntranceRamp';
    const rampSlope = Math.atan2(0.22, 2.2);
    const ramp = p.box(rampGroup, 'Step-free entrance ramp', [2.4, 0.1, 2.2], [0, -0.16, 5.1], 'woodLight', true, true);
    ramp.rotation.x = rampSlope;
    for (const sideX of [-1.16, 1.16]) {
      const curb = p.box(rampGroup, 'Ramp edge curb', [0.08, 0.04, 2.2], [sideX, -0.095, 5.1], 'wood', true, true);
      curb.rotation.x = rampSlope;
    }
    shell.add(rampGroup);

    // Back wall (z in [-5.125, -4.875]) with window opening X [-3.95, -0.55], Y [2.1, 4.75]
    p.box(shell, 'Back wall left panel', [2.175, 6.5, 0.25], [-5.0375, 3.25, -5.0], 'wall', false, true);
    p.box(shell, 'Back wall right panel', [6.675, 6.5, 0.25], [2.7875, 3.25, -5.0], 'wall', false, true);
    p.box(shell, 'Back wall under window', [3.4, 2.1, 0.25], [-2.25, 1.05, -5.0], 'wall', false, true);
    p.box(shell, 'Back wall over window', [3.4, 1.75, 0.25], [-2.25, 5.625, -5.0], 'wall', false, true);

    // Left wall (x = -6.0, z in [-5.125, +4.125]) with solid lounge/art bay and 2 tall front-left windows
    p.box(shell, 'Left wall solid section', [0.25, 6.5, 4.425], [-6.0, 3.25, -2.9125], 'wall', false, true);
    p.box(shell, 'Left wall under windows', [0.25, 1.35, 4.825], [-6.0, 0.675, 1.7125], 'wall', false, true);
    p.box(shell, 'Left wall over windows', [0.25, 1.65, 4.825], [-6.0, 5.675, 1.7125], 'wall', false, true);
    p.box(shell, 'Left wall mid pier', [0.25, 3.5, 0.3], [-6.0, 3.1, 1.55], 'wall', false, true);
    p.box(shell, 'Left wall front pier', [0.25, 3.5, 0.425], [-6.0, 3.1, 3.9125], 'wall', false, true);

    // Right wall (x = +6.0, z in [-5.125, +4.125]) with 3 wide panoramic windows
    p.box(shell, 'Right wall under windows', [0.25, 1.35, 9.25], [6.0, 0.675, -0.5], 'wall', false, true);
    p.box(shell, 'Right wall over windows', [0.25, 1.55, 9.25], [6.0, 5.725, -0.5], 'wall', false, true);
    p.box(shell, 'Right wall back pier', [0.25, 3.6, 0.975], [6.0, 3.15, -4.6375], 'wall', false, true);
    p.box(shell, 'Right wall mid pier 1', [0.25, 3.6, 0.4], [6.0, 3.15, -1.55], 'wall', false, true);
    p.box(shell, 'Right wall mid pier 2', [0.25, 3.6, 0.4], [6.0, 3.15, 1.25], 'wall', false, true);
    p.box(shell, 'Right wall front pier', [0.25, 3.6, 0.475], [6.0, 3.15, 3.8875], 'wall', false, true);

    // Front wall left completely open for unobstructed views & walk-in access, with crisp wall end caps
    p.box(shell, 'Left wall front end cap', [0.27, 6.5, 0.06], [-6.0, 3.25, 4.155], 'trim', false, true);
    p.box(shell, 'Right wall front end cap', [0.27, 6.5, 0.06], [6.0, 3.25, 4.155], 'trim', false, true);
    p.box(shell, 'Entrance welcome mat', [2.05, 0.018, 1.05], [0, 0.009, 3.25], 'sageFabric', false, true);

    // Flush skirting boards along the back, left, and right walls
    p.box(shell, 'Back skirting', [11.75, 0.22, 0.08], [0, 0.11, -4.835], 'woodLight', false, true);
    p.box(shell, 'Left skirting', [0.08, 0.22, 8.75], [-5.835, 0.11, -0.5], 'woodLight', false, true);
    p.box(shell, 'Right skirting', [0.08, 0.22, 8.75], [5.835, 0.11, -0.5], 'woodLight', false, true);

    // Three-sided ceiling perimeter beams + full-span open joists (front edge open)
    p.box(shell, 'Ceiling perimeter back beam', [12.0, 0.18, 0.3], [0, 6.41, -4.85], 'woodLight', true, true);
    p.box(shell, 'Ceiling perimeter left beam', [0.3, 0.18, 9.0], [-5.85, 6.41, -0.5], 'woodLight', true, true);
    p.box(shell, 'Ceiling perimeter right beam', [0.3, 0.18, 9.0], [5.85, 6.41, -0.5], 'woodLight', true, true);
    p.box(shell, 'Left ceiling joist', [0.22, 0.18, 8.7], [-3.6, 6.41, -0.5], 'woodLight', true, true);
    p.box(shell, 'Lounge ceiling joist', [0.22, 0.18, 8.7], [2.95, 6.41, -0.5], 'woodLight', true, true);
  }

  function buildWindowAndGarden(room, p) {
    const winGroup = new THREE.Group();
    winGroup.name = 'WindowAndGarden';
    room.add(winGroup);

    // Window frame inside X [-3.95, -0.55], Y [2.1, 4.75]
    p.box(winGroup, 'Window top frame', [3.56, 0.14, 0.2], [-2.25, 4.68, -4.88], 'trim');
    p.box(winGroup, 'Window sill', [3.66, 0.16, 0.32], [-2.25, 2.15, -4.82], 'woodLight');
    p.box(winGroup, 'Window left frame', [0.14, 2.45, 0.2], [-3.88, 3.42, -4.88], 'trim');
    p.box(winGroup, 'Window right frame', [0.14, 2.45, 0.2], [-0.62, 3.42, -4.88], 'trim');
    p.box(winGroup, 'Window center mullion', [0.08, 2.38, 0.14], [-2.25, 3.42, -4.88], 'trim');

    // Left fixed casement pane (X [-3.81, -2.29])
    p.box(winGroup, 'Fixed window glass', [1.44, 2.24, 0.03], [-3.05, 3.42, -4.88], 'glass', false, false);
    p.box(winGroup, 'Fixed pane vertical bar', [0.06, 2.38, 0.09], [-3.05, 3.42, -4.88], 'trim');
    p.box(winGroup, 'Fixed pane horizontal bar', [1.52, 0.06, 0.09], [-3.05, 3.42, -4.88], 'trim');

    // Right open casement sash hinged at X = -2.21, spanning 1.52 wide
    const openSash = new THREE.Group();
    openSash.name = 'OpenWindowSash';
    openSash.position.set(-2.21, 3.42, -4.84);
    openSash.rotation.y = -0.58;
    winGroup.add(openSash);

    p.box(openSash, 'Open window glass', [1.4, 2.22, 0.03], [0.76, 0, 0], 'glass', false, false);
    p.box(openSash, 'Open sash hinge stile', [0.07, 2.36, 0.09], [0.035, 0, 0.01], 'trim');
    p.box(openSash, 'Open sash latch stile', [0.07, 2.36, 0.09], [1.485, 0, 0.01], 'trim');
    p.box(openSash, 'Open sash top rail', [1.52, 0.07, 0.09], [0.76, 1.145, 0.01], 'trim');
    p.box(openSash, 'Open sash bottom rail', [1.52, 0.07, 0.09], [0.76, -1.145, 0.01], 'trim');
    p.box(openSash, 'Open sash crossbar', [1.38, 0.055, 0.08], [0.76, 0, 0.01], 'trim');
    p.box(openSash, 'Window latch handle', [0.04, 0.14, 0.07], [1.44, -0.06, 0.08], 'brass');

    // Exterior planter & taller garden foliage backdrop behind the back window
    p.box(winGroup, 'Exterior planter trough', [3.7, 0.35, 0.55], [-2.25, 1.92, -5.42], 'wood', false, true);
    p.box(winGroup, 'Garden backdrop panel', [4.2, 3.2, 0.08], [-2.25, 3.4, -5.85], 'skyBackdrop', false, false);
    p.box(winGroup, 'Garden hedge base', [3.9, 1.25, 0.25], [-2.25, 2.55, -5.65], 'greenLight', false, false);
    for (let i = 0; i < 7; i++) {
      p.sphere(
        winGroup,
        'Garden foliage',
        [0.42, 0.45 + (i % 3) * 0.2, 0.26],
        [-3.65 + i * 0.47, 2.35 + (i % 2) * 0.25, -5.46],
        i % 2 ? 'leaf' : 'green',
        14,
        false,
        false
      );
    }

    // Reusable multi-pane window builder for the left, right, and front walls
    function addWallWindow(axis, wallPos, centerAlong, yBottom, span, height, panes, glassMat, sillOutSign) {
      const wg = new THREE.Group();
      wg.name = 'WallWindow';
      const yCenter = yBottom + height / 2;
      const frameD = 0.22;
      const frameT = 0.1;

      if (axis === 'x') {
        p.box(wg, 'Window top frame', [frameD, frameT, span + 0.08], [wallPos, yBottom + height - frameT / 2, centerAlong], 'trim', false, true);
        p.box(wg, 'Window sill', [0.34, 0.12, span + 0.16], [wallPos - sillOutSign * 0.04, yBottom + 0.04, centerAlong], 'woodLight', false, true);
        p.box(wg, 'Window jamb A', [frameD, height, frameT], [wallPos, yCenter, centerAlong - span / 2 + frameT / 2], 'trim', false, true);
        p.box(wg, 'Window jamb B', [frameD, height, frameT], [wallPos, yCenter, centerAlong + span / 2 - frameT / 2], 'trim', false, true);
        p.box(wg, 'Window glass', [0.03, height - 0.18, span - 0.16], [wallPos, yCenter, centerAlong], glassMat, false, false);
        p.box(wg, 'Window transom bar', [0.1, 0.055, span - 0.12], [wallPos, yBottom + height * 0.66, centerAlong], 'trim', false, false);
        for (let i = 1; i < panes; i++) {
          const zM = centerAlong - span / 2 + (span / panes) * i;
          p.box(wg, 'Window mullion', [0.12, height - 0.16, 0.06], [wallPos, yCenter, zM], 'trim', false, false);
        }
      } else {
        p.box(wg, 'Window top frame', [span + 0.08, frameT, frameD], [centerAlong, yBottom + height - frameT / 2, wallPos], 'trim', false, true);
        p.box(wg, 'Window sill', [span + 0.16, 0.12, 0.34], [centerAlong, yBottom + 0.04, wallPos - sillOutSign * 0.04], 'woodLight', false, true);
        p.box(wg, 'Window jamb A', [frameT, height, frameD], [centerAlong - span / 2 + frameT / 2, yCenter, wallPos], 'trim', false, true);
        p.box(wg, 'Window jamb B', [frameT, height, frameD], [centerAlong + span / 2 - frameT / 2, yCenter, wallPos], 'trim', false, true);
        p.box(wg, 'Window glass', [span - 0.16, height - 0.18, 0.03], [centerAlong, yCenter, wallPos], glassMat, false, false);
        p.box(wg, 'Window transom bar', [span - 0.12, 0.055, 0.1], [centerAlong, yBottom + height * 0.66, wallPos], 'trim', false, false);
        for (let i = 1; i < panes; i++) {
          const xM = centerAlong - span / 2 + (span / panes) * i;
          p.box(wg, 'Window mullion', [0.06, height - 0.16, 0.12], [xM, yCenter, wallPos], 'trim', false, false);
        }
      }

      winGroup.add(wg);
    }

    // Left wall: 2 tall sunlit windows (Z [-0.7, 1.4] and [1.7, 3.7]) + exterior greenery trough
    addWallWindow('x', -6.0, 0.35, 1.35, 2.1, 3.5, 2, 'glass', -1);
    addWallWindow('x', -6.0, 2.7, 1.35, 2.0, 3.5, 2, 'glass', -1);
    p.box(winGroup, 'Left exterior planter', [0.46, 0.34, 4.3], [-6.42, 1.18, 1.5], 'wood', false, true);
    for (let i = 0; i < 6; i++) {
      p.sphere(winGroup, 'Left exterior shrub', [0.24, 0.32 + (i % 2) * 0.14, 0.36], [-6.42, 1.54, -0.3 + i * 0.72], i % 2 ? 'leaf' : 'green', 12, false, false);
    }

    // Right wall: 3 panoramic clear-glass windows spanning the lounge (Z [-4.15, -1.75], [-1.35, 1.05], [1.45, 3.65])
    addWallWindow('x', 6.0, -2.95, 1.35, 2.4, 3.6, 2, 'glassClear', 1);
    addWallWindow('x', 6.0, -0.15, 1.35, 2.4, 3.6, 2, 'glassClear', 1);
    addWallWindow('x', 6.0, 2.55, 1.35, 2.2, 3.6, 2, 'glassClear', 1);
    p.box(winGroup, 'Right exterior planter', [0.44, 0.3, 7.6], [6.4, 1.15, -0.25], 'wood', false, true);
    for (let i = 0; i < 10; i++) {
      p.sphere(winGroup, 'Right exterior shrub', [0.22, 0.28 + (i % 3) * 0.1, 0.36], [6.4, 1.46, -3.65 + i * 0.76], i % 2 ? 'leaf2' : 'leaf', 12, false, false);
    }
  }

  function buildWallSign(room, p) {
    const signGroup = new THREE.Group();
    signGroup.name = 'WallSign';
    room.add(signGroup);

    p.box(signGroup, 'Sign board', [2.7, 1.15, 0.12], [2.05, 4.55, -4.81], 'woodLight');
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.48, 0.93),
      new THREE.MeshBasicMaterial({ map: createSignTexture(['Quiet Corner', 'RELAX · UNWIND · DE-STRESS']) })
    );
    signPlane.name = 'Sign face';
    signPlane.position.set(2.05, 4.55, -4.745);
    signGroup.add(signPlane);

    for (const x of [0.83, 3.27]) {
      for (const y of [4.15, 4.95]) {
        p.sphere(signGroup, 'Sign screw', [0.032, 0.032, 0.02], [x, y, -4.74], 'brass', 10);
      }
    }
  }

  function buildLoungeShelf(room, p) {
    // Positioned cleanly in left corner X [-5.78, -4.12], completely clear of window frame (X >= -3.95)
    const shelfUnit = new THREE.Group();
    shelfUnit.name = 'LoungeShelf';
    shelfUnit.position.set(-4.95, 0, -4.6);
    room.add(shelfUnit);

    const width = 1.66;
    const height = 3.45;
    const depth = 0.52;

    // Grounded plinth and frame resting on Y = 0
    p.box(shelfUnit, 'Shelf plinth', [width - 0.04, 0.14, depth - 0.04], [0, 0.07, 0], 'wood');
    p.box(shelfUnit, 'Shelf backing', [width - 0.04, height - 0.14, 0.06], [0, height / 2 + 0.05, -depth / 2 + 0.03], 'wood');
    p.box(shelfUnit, 'Shelf left side', [0.09, height, depth], [-width / 2 + 0.045, height / 2, 0], 'wood');
    p.box(shelfUnit, 'Shelf right side', [0.09, height, depth], [width / 2 - 0.045, height / 2, 0], 'wood');

    const shelfHeights = [0.18, 1.0, 1.82, 2.64, 3.4];
    for (const y of shelfHeights) {
      p.box(shelfUnit, 'Lounge shelf board', [width, 0.09, depth], [0, y, 0], 'woodLight');
    }

    // Row 0: Rolled cozy throw blankets & spare pillow
    const row0Y = shelfHeights[0] + 0.045;
    const blanketColors = ['sageFabric', 'roseFabric', 'linen'];
    blanketColors.forEach((mat, idx) => {
      const roll = p.cylinder(shelfUnit, 'Rolled throw blanket', 0.12, 0.12, 0.34, [-0.46 + idx * 0.28, row0Y + 0.12, 0.02], mat, 14);
      roll.rotation.x = Math.PI / 2;
    });
    p.sphere(shelfUnit, 'Folded shelf cushion', [0.22, 0.14, 0.18], [0.46, row0Y + 0.13, 0.02], 'sofaFabric', 14);

    // Row 1: Warm tea canisters, diffuser & calming lantern
    const row1Y = shelfHeights[1] + 0.045;
    p.cylinder(shelfUnit, 'Tea canister 1', 0.11, 0.11, 0.28, [-0.48, row1Y + 0.14, 0.03], 'sage', 14);
    p.cylinder(shelfUnit, 'Tea canister 2', 0.095, 0.095, 0.22, [-0.22, row1Y + 0.11, 0.03], 'pot', 14);
    p.cylinder(shelfUnit, 'Aroma diffuser base', 0.13, 0.16, 0.14, [0.14, row1Y + 0.07, 0.03], 'trim', 14);
    p.cylinder(shelfUnit, 'Aroma diffuser neck', 0.04, 0.11, 0.14, [0.14, row1Y + 0.2, 0.03], 'linen', 14);
    p.sphere(shelfUnit, 'Warm shelf lantern', [0.14, 0.16, 0.14], [0.48, row1Y + 0.16, 0.03], 'bulb', 14, false, false);

    // Row 2: Potted plants & calming greenery
    const row2Y = shelfHeights[2] + 0.045;
    p.cylinder(shelfUnit, 'Shelf planter left', 0.15, 0.11, 0.22, [-0.42, row2Y + 0.11, 0.02], 'pot', 14);
    p.sphere(shelfUnit, 'Shelf foliage left', [0.2, 0.18, 0.18], [-0.42, row2Y + 0.3, 0.02], 'leaf', 14);
    p.box(shelfUnit, 'Wooden trinket bowl', [0.34, 0.08, 0.24], [0.05, row2Y + 0.04, 0.02], 'woodLight');
    p.cylinder(shelfUnit, 'Shelf planter right', 0.13, 0.1, 0.19, [0.46, row2Y + 0.095, 0.02], 'pot2', 14);
    p.sphere(shelfUnit, 'Shelf foliage right', [0.17, 0.16, 0.16], [0.46, row2Y + 0.25, 0.02], 'leaf2', 12);

    // Small shelf planter on top shelf (row 3)
    const miniPotY = shelfHeights[3] + 0.045;
    p.cylinder(shelfUnit, 'Shelf mini planter', 0.16, 0.12, 0.22, [0.35, miniPotY + 0.11, 0.02], 'pot2', 14);
    p.sphere(shelfUnit, 'Shelf succulent', [0.18, 0.14, 0.16], [0.35, miniPotY + 0.27, 0.02], 'leaf2', 12);
  }

  function buildRelaxationCorner(room, p) {
    const relaxCorner = new THREE.Group();
    relaxCorner.name = 'RelaxationCorner';
    room.add(relaxCorner);

    // Soft round woven accent mat grounding the sunlit window nook
    const nookMatTop = 0.022;
    p.cylinder(relaxCorner, 'Window nook mat', 1.32, 1.32, nookMatTop, [-2.65, nookMatTop / 2, -2.5], 'rug', 36, false, true);

    // Cozy cushioned lounge armchair in the sunny window nook angled toward the room center
    const loungeChair = new THREE.Group();
    loungeChair.name = 'LoungeArmchair';
    loungeChair.position.set(-2.55, nookMatTop, -2.55);
    loungeChair.rotation.y = 0.45;
    relaxCorner.add(loungeChair);

    for (const dx of [-0.48, 0.48]) {
      for (const dz of [-0.44, 0.44]) {
        p.cylinder(loungeChair, 'Lounge chair leg', 0.055, 0.04, 0.36, [dx, 0.18, dz], 'wood', 12);
      }
    }
    p.box(loungeChair, 'Lounge chair base', [1.18, 0.18, 1.06], [0, 0.44, 0], 'woodLight');
    p.sphere(loungeChair, 'Lounge seat cushion', [0.58, 0.16, 0.52], [0, 0.61, 0.04], 'sageFabric', 22);
    p.box(loungeChair, 'Lounge chair back frame', [1.18, 0.88, 0.16], [0, 0.92, -0.46], 'woodLight');
    const backCushion = p.sphere(loungeChair, 'Lounge back cushion', [0.54, 0.42, 0.18], [0, 1.0, -0.26], 'sageFabric', 22);
    backCushion.rotation.x = -0.14;
    p.box(loungeChair, 'Lounge arm left', [0.14, 0.48, 1.02], [-0.56, 0.72, 0], 'wood');
    p.box(loungeChair, 'Lounge arm right', [0.14, 0.48, 1.02], [0.56, 0.72, 0], 'wood');
    const accentPillow = p.sphere(loungeChair, 'Lounge lumbar pillow', [0.3, 0.19, 0.14], [0.06, 0.8, -0.05], 'roseFabric', 18);
    accentPillow.rotation.set(-0.22, -0.12, 0.08);

    // Small wooden charging side stand beside the armchair and wall outlet
    const standX = -4.45;
    const standZ = -2.35;
    p.cylinder(relaxCorner, 'Side stand top', 0.4, 0.4, 0.07, [standX, 0.62, standZ], 'woodLight', 22);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      p.cylinder(relaxCorner, 'Side stand leg', 0.035, 0.025, 0.585, [standX + Math.cos(a) * 0.23, 0.292, standZ + Math.sin(a) * 0.23], 'wood', 10);
    }
    p.box(relaxCorner, 'Phone charging pad', [0.24, 0.035, 0.16], [standX + 0.08, 0.672, standZ + 0.08], 'black');
    p.cylinder(relaxCorner, 'Warm aroma candle', 0.075, 0.07, 0.14, [standX - 0.12, 0.725, standZ - 0.08], 'linen', 14);
    p.sphere(relaxCorner, 'Candle glow', [0.03, 0.04, 0.03], [standX - 0.12, 0.81, standZ - 0.08], 'bulb', 10, false, false);

    // Soft round woven floor cushion / pouf along the left relaxation area
    const pouf = new THREE.Group();
    pouf.name = 'FloorPouf';
    pouf.position.set(-4.55, 0, -0.35);
    relaxCorner.add(pouf);
    p.sphere(pouf, 'Pouf cushion body', [0.56, 0.24, 0.56], [0, 0.21, 0], 'linen', 24);
    p.sphere(pouf, 'Pouf top tuft', [0.36, 0.1, 0.36], [0, 0.36, 0], 'sageFabric', 20);

    // Soothing framed botanical & acoustic panels on the left wall
    [
      { z: -3.1, fill: 'sageFabric', accent: 'linen' },
      { z: -1.55, fill: 'roseFabric', accent: 'linen' }
    ].forEach((panel, idx) => {
      p.box(relaxCorner, `Wall frame ${idx + 1}`, [0.05, 1.18, 0.92], [-5.85, 3.35, panel.z], 'woodLight');
      p.box(relaxCorner, `Wall mat ${idx + 1}`, [0.055, 1.02, 0.76], [-5.845, 3.35, panel.z], panel.accent);
      p.box(relaxCorner, `Wall art ${idx + 1}`, [0.06, 0.72, 0.52], [-5.84, 3.35, panel.z], panel.fill);
    });

    // Wall-mounted charging point flush on the left return wall (X = -5.875, Z = -2.35)
    p.box(relaxCorner, 'Charging point plate', [0.06, 0.48, 0.42], [-5.845, 1.15, -2.35], 'trim');
    for (const dz of [-0.08, 0.08]) {
      p.sphere(relaxCorner, 'Outlet socket', [0.018, 0.036, 0.036], [-5.812, 1.19, -2.35 + dz], 'black', 10);
    }
    p.sphere(relaxCorner, 'Charging status dot', [0.012, 0.018, 0.018], [-5.812, 1.03, -2.35], 'green', 10);
  }

  function buildProceduralFallbackSofa(parent, p, rugTop) {
    const sofa = new THREE.Group();
    sofa.name = 'FallbackSectionalSofa';
    sofa.position.set(2.29, rugTop, -2.15);
    parent.add(sofa);

    p.box(sofa, 'Sofa main base', [5.28, 0.48, 1.76], [0, 0.24, -1.32], 'sofaFabric');
    p.box(sofa, 'Sofa chaise base', [1.76, 0.48, 2.64], [-1.76, 0.24, 0.88], 'sofaFabric');
    p.box(sofa, 'Sofa back frame', [5.28, 0.72, 0.32], [0, 0.84, -2.04], 'sofaFabric');
    p.box(sofa, 'Sofa chaise back', [0.32, 0.72, 2.7], [-2.48, 0.84, -0.68], 'sofaFabric');
    p.box(sofa, 'Sofa right arm', [0.32, 0.56, 1.76], [2.48, 0.76, -1.32], 'sofaFabric');
  }

  function loadSofaModel(parent, p, mats, rugTop) {
    const sofaAnchor = new THREE.Group();
    sofaAnchor.name = 'ProvidedSofa';
    parent.add(sofaAnchor);

    const targetMinX = -0.15;
    const targetMinZ = -4.25;
    const sofaScale = 0.85;

    const upgradeMaterial = (srcMat) => {
      if (!srcMat) return mats.sofaFabric;
      const name = srcMat.name || '';
      if (name === 'm_sofa') {
        return mats.sofaFabric;
      }
      if (name === 'm_sofa_bottom') {
        return new THREE.MeshStandardMaterial({
          color: srcMat.color ? srcMat.color.clone() : new THREE.Color('#2b241c'),
          roughness: 0.82,
          metalness: 0.05
        });
      }
      return new THREE.MeshStandardMaterial({
        color: srcMat.color ? srcMat.color.clone() : new THREE.Color('#b77357'),
        roughness: 0.92,
        metalness: 0.02
      });
    };

    const placeLoadedSofa = (obj) => {
      obj.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        if (Array.isArray(child.material)) {
          child.material = child.material.map(upgradeMaterial);
        } else {
          child.material = upgradeMaterial(child.material);
        }
      });

      obj.scale.setScalar(sofaScale);
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      obj.position.set(
        targetMinX - box.min.x,
        rugTop - box.min.y,
        targetMinZ - box.min.z
      );
      sofaAnchor.add(obj);

      // Soft accent throw pillows nestled into the L-sofa corners
      const pillow1 = p.sphere(sofaAnchor, 'Sofa sage pillow', [0.3, 0.28, 0.15], [targetMinX + 1.15, rugTop + 0.62, targetMinZ + 0.92], 'sageFabric', 20);
      pillow1.rotation.set(-0.24, 0.35, -0.14);
      const pillow2 = p.sphere(sofaAnchor, 'Sofa blush pillow', [0.29, 0.27, 0.15], [targetMinX + 4.05, rugTop + 0.62, targetMinZ + 0.88], 'roseFabric', 20);
      pillow2.rotation.set(-0.22, -0.28, 0.14);
      const pillow3 = p.sphere(sofaAnchor, 'Sofa linen pillow', [0.27, 0.25, 0.14], [targetMinX + 0.85, rugTop + 0.6, targetMinZ + 2.55], 'linen', 20);
      pillow3.rotation.set(0.18, 1.25, -0.15);
    };

    if (typeof THREE.MTLLoader !== 'function' || typeof THREE.OBJLoader !== 'function') {
      buildProceduralFallbackSofa(sofaAnchor, p, rugTop);
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const mtlLoader = new THREE.MTLLoader();
      mtlLoader.setPath('models/sofa/');
      mtlLoader.load(
        'sofa.mtl',
        (materials) => {
          materials.preload();
          const objLoader = new THREE.OBJLoader();
          objLoader.setMaterials(materials);
          objLoader.setPath('models/sofa/');
          objLoader.load(
            'sofa.obj',
            (obj) => {
              placeLoadedSofa(obj);
              resolve();
            },
            undefined,
            (err) => {
              console.warn('Could not load sofa.obj, using fallback sofa:', err);
              buildProceduralFallbackSofa(sofaAnchor, p, rugTop);
              resolve();
            }
          );
        },
        undefined,
        (err) => {
          console.warn('Could not load sofa.mtl, loading OBJ with fallback materials:', err);
          const objLoader = new THREE.OBJLoader();
          objLoader.setPath('models/sofa/');
          objLoader.load(
            'sofa.obj',
            (obj) => {
              placeLoadedSofa(obj);
              resolve();
            },
            undefined,
            () => {
              buildProceduralFallbackSofa(sofaAnchor, p, rugTop);
              resolve();
            }
          );
        }
      );
    });
  }

  function buildLoungeZone(room, p, mats) {
    const lounge = new THREE.Group();
    lounge.name = 'LoungeZone';
    room.add(lounge);

    // Large soft woven area rug anchoring the L-sofa + tea table hub (X [-0.95, 5.25], Z [-4.05, 1.45])
    const rugTop = 0.024;
    p.box(lounge, 'Striped rug', [6.2, rugTop, 5.5], [2.15, rugTop / 2, -1.3], 'rug', false, true);
    for (let x = -0.7; x <= 4.95; x += 0.56) {
      p.box(lounge, 'Rug stripe', [0.024, 0.004, 5.38], [x, rugTop + 0.002, -1.3], 'rugLine', false, true);
    }
    for (const fringeZ of [-4.08, 1.48]) {
      p.box(lounge, 'Rug fringe border', [6.2, 0.012, 0.08], [2.15, 0.006, fringeZ], 'linen', false, true);
    }

    // Low round tea table nestled inside the L-sofa pocket directly beneath the pendant lamp
    const tableX = 2.95;
    const tableZ = -0.95;
    const tableGroup = new THREE.Group();
    tableGroup.name = 'TeaTableGroup';
    tableGroup.position.set(tableX, rugTop, tableZ);
    lounge.add(tableGroup);

    p.cylinder(tableGroup, 'Tea table top', 0.92, 0.92, 0.11, [0, 0.72, 0], 'woodLight', 28);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      p.cylinder(
        tableGroup,
        'Tea table leg',
        0.052,
        0.038,
        0.67,
        [Math.cos(angle) * 0.58, 0.335, Math.sin(angle) * 0.58],
        'wood',
        12
      );
    }

    // Ceramic teapot, warm mugs & small succulent on tea table top (y = 0.775)
    p.sphere(tableGroup, 'Ceramic teapot body', [0.18, 0.15, 0.18], [-0.16, 0.915, -0.08], 'pot2', 18);
    p.cylinder(tableGroup, 'Ceramic teapot lid', 0.085, 0.095, 0.04, [-0.16, 1.06, -0.08], 'trim', 14);
    p.cylinder(tableGroup, 'Tea mug 1', 0.08, 0.07, 0.15, [0.24, 0.85, 0.18], 'trim', 16);
    p.cylinder(tableGroup, 'Tea mug 2', 0.08, 0.07, 0.15, [-0.36, 0.85, 0.28], 'sageFabric', 16);
    p.cylinder(tableGroup, 'Table succulent pot', 0.12, 0.095, 0.13, [0.2, 0.84, -0.28], 'pot', 14);
    p.sphere(tableGroup, 'Table succulent leaves', [0.14, 0.1, 0.14], [0.2, 0.95, -0.28], 'leaf2', 14);

    // High-definition sculpted cloud sofa lounger facing the tea table & L-sofa
    function buildCloudSofa(parent, x, z, rotateY = 0, scale = 1.05) {
      const group = new THREE.Group();
      group.name = 'CloudSofa';
      group.position.set(x, 0, z);
      group.rotation.y = rotateY;
      group.scale.setScalar(scale);
      parent.add(group);

      const radialSegs = 128;
      const topRings = 36;
      const seamRings = 2;
      const skirtRings = 12;
      const bottomRings = 8;
      const totalRings = topRings + seamRings + skirtRings + bottomRings + 1;

      const rx = 1.1;
      const rz = 1.04;
      const pitX = -0.02;
      const pitZ = 0.16;
      const yPit = 0.31;
      const yBaseWaist = 0.41;

      const ringVertices = [];
      const waistPoints = [];

      const evalWaistRadius = (theta) => {
        const organic = 1 + 0.018 * Math.sin(theta * 2 + 0.4) + 0.01 * Math.cos(theta * 3 - 0.7);
        return { wx: rx * organic, wz: rz * organic };
      };

      const evalWaistY = (theta) => {
        const back = -Math.sin(theta);
        return yBaseWaist + 0.028 * Math.max(0, back) + 0.01 * Math.sin(theta * 3 + 0.5);
      };

      // Build profile rings from sunken seat center -> waist seam -> skirt -> flat bottom center
      for (let r = 0; r < totalRings; r++) {
        const ring = [];
        for (let j = 0; j <= radialSegs; j++) {
          const u = j / radialSegs;
          const theta = u * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const back = -sinT;
          const back01 = Math.max(0, Math.min(1, (back + 0.35) / 1.35));
          const { wx, wz } = evalWaistRadius(theta);
          const yWaist = evalWaistY(theta);

          let px = 0;
          let py = 0;
          let pz = 0;
          let ao = 1;
          let vCoord = 0;

          if (r <= topRings) {
            const s = r / topRings;
            const radialEase = Math.pow(s, 0.94);
            const lipBulge = 1 + 0.035 * Math.sin(s * Math.PI);
            const targetX = wx * cosT * lipBulge;
            const targetZ = wz * sinT * lipBulge;
            px = pitX * (1 - radialEase) + targetX * radialEase;
            pz = pitZ * (1 - radialEase) + targetZ * radialEase;

            const asym =
              0.085 * Math.sin(theta * 2 + 0.75) +
              0.07 * Math.exp(-Math.pow(theta + 0.95, 2) * 2.1);
            const yPeak = 0.57 + 0.62 * Math.pow(back01, 1.32) + asym * back01;
            const bowl = Math.pow(s, 1.28);
            const dome = Math.sin(bowl * Math.PI);
            const baseBlend = yPit * (1 - s) + yWaist * s;
            const ySmooth = baseBlend + (yPeak - (yPit + yWaist) * 0.5) * dome;

            // Multi-frequency organic radial cloth gathers and backrest folds
            const foldEnv = Math.sin(Math.pow(s, 0.88) * Math.PI) * (0.32 + 0.68 * back01);
            const wTheta = theta + 0.28 * Math.sin(theta * 3 + 0.4) + 0.14 * Math.cos(theta * 5 - 0.8);
            const f1 = Math.sin(wTheta * 11 + s * 1.45);
            const crease1 = f1 < 0 ? -Math.pow(-f1, 0.66) : Math.pow(f1, 1.25) * 0.65;
            const f2 = Math.sin(wTheta * 23 - s * 2.5 + 1.1);
            const crease2 = f2 < 0 ? -Math.pow(-f2, 0.72) : Math.pow(f2, 1.2) * 0.5;
            const f3 = Math.sin(s * 15 + Math.cos(theta * 4) * 1.9) * back01;
            const disp = foldEnv * (0.048 * crease1 + 0.022 * crease2 + 0.012 * f3);

            // Push folds outward along radial slope + upward
            const radialPush = disp * 0.42 * (1 - s * 0.4);
            px += cosT * radialPush;
            pz += sinT * radialPush;
            py = ySmooth + disp;

            // Baked vertex AO for deep seat bowl and cloth fold valleys
            const pitShade = 0.16 * (1 - Math.min(1, s / 0.45));
            const foldShade = THREE.MathUtils.clamp(disp * 2.4, -0.22, 0.08);
            ao = THREE.MathUtils.clamp(0.96 - pitShade + foldShade, 0.58, 1.04);
            vCoord = s * 0.65;
          } else if (r <= topRings + seamRings) {
            // Stitched waist tuck groove
            const seamT = (r - topRings) / seamRings;
            const tuck = 1 - 0.018 * Math.sin(seamT * Math.PI);
            px = wx * cosT * tuck;
            pz = wz * sinT * tuck;
            py = yWaist - seamT * 0.018;
            ao = 0.78 + 0.12 * Math.abs(seamT - 0.5) * 2;
            vCoord = 0.65 + seamT * 0.03;

            if (r === topRings + 1 && j < radialSegs) {
              waistPoints.push(new THREE.Vector3(wx * cosT * 0.992, yWaist - 0.008, wz * sinT * 0.992));
            }
          } else if (r <= topRings + seamRings + skirtRings) {
            // Plump lower drum skirt curving softly to floor edge
            const k = (r - topRings - seamRings) / skirtRings;
            const belly = 1 + 0.032 * Math.sin(k * Math.PI * 0.85) - 0.045 * Math.pow(k, 3.2);
            const ripple = 0.004 * Math.sin(theta * 14 + k * 2.0) * (1 - k);
            px = wx * cosT * (belly + ripple);
            pz = wz * sinT * (belly + ripple);
            py = Math.max(0.035, (yWaist - 0.018) * (1 - k) + 0.025 * Math.sin(k * Math.PI));
            if (r === topRings + seamRings + skirtRings) py = 0.04;
            ao = THREE.MathUtils.clamp(0.95 - 0.18 * Math.pow(k, 2.2), 0.72, 0.98);
            vCoord = 0.68 + k * 0.25;
          } else {
            // Rounded floor fillet closing flat at y = 0
            const b = (r - topRings - seamRings - skirtRings) / bottomRings;
            const rad = 0.955 * (1 - b);
            px = wx * cosT * rad;
            pz = wz * sinT * rad;
            py = 0.04 * Math.pow(1 - b, 1.8);
            ao = 0.58;
            vCoord = 0.93 + b * 0.07;
          }

          ring.push({ x: px, y: py, z: pz, ao, u: u * 2.0, v: vCoord });
        }
        ringVertices.push(ring);
      }

      const positions = [];
      const uvs = [];
      const colors = [];
      const indices = [];

      for (let r = 0; r < totalRings; r++) {
        for (let j = 0; j <= radialSegs; j++) {
          const vert = ringVertices[r][j];
          positions.push(vert.x, vert.y, vert.z);
          uvs.push(vert.u, vert.v);
          colors.push(vert.ao, vert.ao, vert.ao);
        }
      }

      const stride = radialSegs + 1;
      for (let r = 0; r < totalRings - 1; r++) {
        for (let j = 0; j < radialSegs; j++) {
          const a = r * stride + j;
          const b = (r + 1) * stride + j;
          const c = (r + 1) * stride + (j + 1);
          const d = r * stride + (j + 1);
          indices.push(a, d, b);
          indices.push(d, c, b);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();

      // Weld normals smoothly across the theta = 0 / 2pi seam column
      const normAttr = geometry.attributes.normal;
      for (let r = 0; r < totalRings; r++) {
        const i0 = r * stride;
        const i1 = r * stride + radialSegs;
        const nx = normAttr.getX(i0) + normAttr.getX(i1);
        const ny = normAttr.getY(i0) + normAttr.getY(i1);
        const nz = normAttr.getZ(i0) + normAttr.getZ(i1);
        const len = Math.hypot(nx, ny, nz) || 1;
        normAttr.setXYZ(i0, nx / len, ny / len, nz / len);
        normAttr.setXYZ(i1, nx / len, ny / len, nz / len);
      }
      normAttr.needsUpdate = true;

      const cloudMesh = new THREE.Mesh(geometry, mats.cloudSofa);
      cloudMesh.name = 'CloudSofaBody';
      cloudMesh.castShadow = true;
      cloudMesh.receiveShadow = true;
      group.add(cloudMesh);

      // Circumferential stitched piping seam cord around the waist
      const pipingCurve = new THREE.CatmullRomCurve3(waistPoints, true);
      const pipingGeo = new THREE.TubeGeometry(pipingCurve, radialSegs, 0.013, 6, true);
      const pipingMesh = new THREE.Mesh(pipingGeo, mats.cloudPiping);
      pipingMesh.name = 'CloudSofaPiping';
      pipingMesh.castShadow = true;
      group.add(pipingMesh);

      return group;
    }

    buildCloudSofa(lounge, -2.05, 1.55, 0.88, 1.02);

    return loadSofaModel(lounge, p, mats, rugTop);
  }

  function buildPlants(room, p) {
    const plants = new THREE.Group();
    plants.name = 'Plants';
    room.add(plants);

    function addPlant(x, z, scale = 1) {
      const group = new THREE.Group();
      group.name = 'PottedPlant';
      group.position.set(x, 0, z);
      group.scale.setScalar(scale);
      plants.add(group);

      p.cylinder(group, 'Terracotta planter', 0.35, 0.27, 0.55, [0, 0.275, 0], 'pot', 16);
      p.cylinder(group, 'Planter rim', 0.37, 0.36, 0.06, [0, 0.53, 0], 'pot', 16);
      p.cylinder(group, 'Soil', 0.3, 0.3, 0.035, [0, 0.55, 0], 'wood', 16);
      p.cylinder(group, 'Plant stem', 0.025, 0.04, 0.82, [0, 0.94, 0], 'green', 8);

      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const y = 0.85 + (i % 3) * 0.2;
        const leaf = p.sphere(
          group,
          'Plant leaf',
          [0.16, 0.42, 0.075],
          [Math.cos(angle) * 0.25, y, Math.sin(angle) * 0.15],
          i % 2 ? 'leaf' : 'leaf2',
          14
        );
        leaf.rotation.z = Math.cos(angle) * 0.65;
        leaf.rotation.x = Math.sin(angle) * 0.45;
      }
    }

    addPlant(-5.25, -3.45, 1.05);
    addPlant(-5.25, 1.15, 1.15);
    addPlant(5.3, 0.95, 1.25);
    addPlant(-0.85, -4.15, 0.85);

    // Small potted greenery resting on the sunny window sill
    p.cylinder(plants, 'Window sill pot', 0.14, 0.11, 0.18, [-3.2, 2.32, -4.78], 'pot2', 14);
    p.sphere(plants, 'Window sill foliage', [0.18, 0.15, 0.16], [-3.2, 2.48, -4.78], 'leaf2', 12);
  }

  function buildAtmosphereFixtures(room, p, mats) {
    const fixtures = new THREE.Group();
    fixtures.name = 'AtmosphereFixtures';
    room.add(fixtures);

    // Wall-mounted speaker shelf flush against back wall (z = -4.875)
    p.box(fixtures, 'Speaker wall shelf', [1.2, 0.09, 0.52], [4.6, 2.55, -4.615], 'woodLight');
    for (const bx of [4.2, 5.0]) {
      p.box(fixtures, 'Shelf bracket', [0.07, 0.18, 0.32], [bx, 2.415, -4.715], 'wood');
    }
    p.box(fixtures, 'Music system', [0.5, 0.3, 0.32], [4.6, 2.745, -4.6], 'wood');
    p.sphere(fixtures, 'Speaker cone', [0.11, 0.11, 0.025], [4.6, 2.745, -4.435], 'black', 16);
    p.sphere(fixtures, 'Speaker indicator', [0.024, 0.024, 0.02], [4.79, 2.81, -4.42], 'bulb', 10);

    // Pendant lamp mounted cleanly to the lounge ceiling joist above the tea table & L-sofa at (2.95, 6.32, -0.95)
    p.cylinder(fixtures, 'Pendant cable', 0.018, 0.018, 1.14, [2.95, 5.75, -0.95], 'black', 10);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.46, 0.34, 40, 1, true), mats.shade);
    shade.name = 'Pendant shade';
    shade.position.set(2.95, 5.18, -0.95);
    shade.castShadow = true;
    fixtures.add(shade);
    p.cylinder(fixtures, 'Pendant rim', 0.46, 0.46, 0.06, [2.95, 5.0, -0.95], 'woodLight', 32);
    p.sphere(fixtures, 'Pendant bulb', [0.19, 0.19, 0.19], [2.95, 4.87, -0.95], 'bulb', 18, false, false);

    // Warm string lights mounted above the sign (y = 6.08 -> 5.48)
    const cablePoints = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = -5.4 + 10.8 * t;
      const y = 6.08 - Math.sin(t * Math.PI) * 0.6;
      cablePoints.push(new THREE.Vector3(x, y, -4.62));
    }
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePoints), 60, 0.02, 6, false),
      mats.black
    );
    cable.name = 'String light cable';
    fixtures.add(cable);

    for (let i = 1; i < 18; i++) {
      const t = i / 18;
      const x = -5.4 + 10.8 * t;
      const y = 6.08 - Math.sin(t * Math.PI) * 0.6;
      p.cylinder(fixtures, 'Bulb socket', 0.036, 0.036, 0.1, [x, y - 0.06, -4.62], 'black', 8, false, false);
      p.sphere(fixtures, 'String light bulb', [0.1, 0.1, 0.1], [x, y - 0.15, -4.62], 'bulb', 12, false, false);
    }

    // Split AC indoor unit mounted high on the back-right wall above the speaker shelf
    const acGroup = new THREE.Group();
    acGroup.name = 'ACVentilationUnit';
    acGroup.position.set(4.55, 5.32, -4.68);
    fixtures.add(acGroup);

    p.box(acGroup, 'AC main body', [2.15, 0.56, 0.38], [0, 0, 0], 'trim');
    p.box(acGroup, 'AC curved front fascia', [2.08, 0.38, 0.06], [0, 0.06, 0.195], 'linen');
    p.box(acGroup, 'AC top intake slot', [1.85, 0.04, 0.2], [0, 0.285, -0.02], 'black');
    p.box(acGroup, 'AC air outlet cavity', [1.84, 0.1, 0.09], [0, -0.2, 0.155], 'black');
    const acVane = p.box(acGroup, 'AC airflow deflector vane', [1.82, 0.03, 0.11], [0, -0.22, 0.18], 'trim');
    acVane.rotation.x = 0.42;
    p.sphere(acGroup, 'AC status LED', [0.024, 0.024, 0.018], [0.82, 0.04, 0.23], 'acLed', 10, false, false);
    const acDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.12),
      new THREE.MeshBasicMaterial({
        map: createSignTexture(['22°C'], { width: 256, height: 128, bg: '#3e443d', edge: '#6d756b', title: '#9ef0d6' })
      })
    );
    acDisplay.name = 'AC temperature display';
    acDisplay.position.set(0.62, 0.04, 0.228);
    acGroup.add(acDisplay);

    // Cross-ventilation fresh-air grille mounted high on the left wall
    const ventGroup = new THREE.Group();
    ventGroup.name = 'VentilationGrille';
    ventGroup.position.set(-5.85, 5.38, -2.35);
    fixtures.add(ventGroup);

    p.box(ventGroup, 'Vent outer frame', [0.06, 0.56, 1.1], [0, 0, 0], 'trim');
    p.box(ventGroup, 'Vent recessed duct', [0.07, 0.42, 0.96], [0.01, 0, 0], 'black');
    for (let i = -2; i <= 2; i++) {
      const louver = p.box(ventGroup, 'Ventilation louver', [0.05, 0.028, 0.92], [0.03, i * 0.075, 0], 'linen');
      louver.rotation.z = -0.35;
    }
  }

  function createLighting(scene, renderer, mats) {
    const ambient = new THREE.HemisphereLight('#fff9ee', '#8f9682', CONFIG.moods.day.ambientIntensity);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight('#fff2d8', CONFIG.moods.day.sunIntensity);
    sun.position.set(-5, 8.5, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -8;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 6;
    scene.add(sun);

    const fill = new THREE.PointLight('#e8f0e2', CONFIG.moods.day.fillIntensity, 16, 2);
    fill.position.set(-2.2, 3.4, -2.4);
    scene.add(fill);

    const windowGlow = new THREE.DirectionalLight(CONFIG.moods.day.windowColor, CONFIG.moods.day.windowIntensity);
    windowGlow.position.set(-2.2, 3.6, 1.5);
    scene.add(windowGlow);

    const pendantLight = new THREE.PointLight('#ffe5b4', CONFIG.moods.day.pendantIntensity, 14, 2);
    pendantLight.position.set(2.95, 4.72, -0.95);
    pendantLight.castShadow = true;
    pendantLight.shadow.mapSize.set(512, 512);
    pendantLight.shadow.bias = -0.001;
    scene.add(pendantLight);

    const stringLight = new THREE.PointLight('#ffe0a4', CONFIG.moods.day.stringIntensity, 12, 2);
    stringLight.position.set(0, 5.1, -3.5);
    scene.add(stringLight);

    let activeMood = 'day';
    const targetBg = new THREE.Color(CONFIG.moods.day.bg);
    const targetWindowColor = new THREE.Color(CONFIG.moods.day.windowColor);

    function setMood(mood) {
      activeMood = mood === 'evening' ? 'evening' : 'day';
      const preset = CONFIG.moods[activeMood];
      targetBg.set(preset.bg);
      targetWindowColor.set(preset.windowColor);
    }

    function update(dt, elapsed) {
      const preset = CONFIG.moods[activeMood];
      const blend = 1 - Math.exp(-dt * 4.5);
      const pulse = Math.sin(elapsed * 0.7) * 0.6;

      scene.background.lerp(targetBg, blend);
      scene.fog.color.copy(scene.background);
      scene.fog.near = THREE.MathUtils.lerp(scene.fog.near, preset.fogNear, blend);
      scene.fog.far = THREE.MathUtils.lerp(scene.fog.far, preset.fogFar, blend);

      sun.intensity = THREE.MathUtils.lerp(sun.intensity, preset.sunIntensity, blend);
      ambient.intensity = THREE.MathUtils.lerp(ambient.intensity, preset.ambientIntensity, blend);
      fill.intensity = THREE.MathUtils.lerp(fill.intensity, preset.fillIntensity, blend);
      windowGlow.color.lerp(targetWindowColor, blend);
      windowGlow.intensity = THREE.MathUtils.lerp(windowGlow.intensity, preset.windowIntensity, blend);

      const basePendant = preset.pendantIntensity + pulse * 0.08;
      const baseString = preset.stringIntensity + pulse * 0.04;
      pendantLight.intensity = THREE.MathUtils.lerp(pendantLight.intensity, basePendant, blend);
      stringLight.intensity = THREE.MathUtils.lerp(stringLight.intensity, baseString, blend);
      mats.bulb.emissiveIntensity = THREE.MathUtils.lerp(mats.bulb.emissiveIntensity, preset.bulbEmissive, blend);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, preset.exposure, blend);
    }

    return { setMood, update };
  }

  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.moods.day.bg);
    scene.fog = new THREE.Fog(CONFIG.moods.day.bg, CONFIG.moods.day.fogNear, CONFIG.moods.day.fogFar);

    const camera = new THREE.PerspectiveCamera(
      CONFIG.camera.fov,
      1,
      CONFIG.camera.near,
      CONFIG.camera.far
    );
    camera.position.copy(CONFIG.camera.homePosition);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = CONFIG.moods.day.exposure;
    mount.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(CONFIG.camera.homeTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 5;
    controls.maxDistance = 23;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minAzimuthAngle = -Math.PI * 0.48;
    controls.maxAzimuthAngle = Math.PI * 0.48;
    controls.update();

    const mats = createMaterials();
    const primitives = createPrimitives(mats);

    const room = new THREE.Group();
    room.name = 'QuietCornerRoom';
    scene.add(room);

    buildRoomShell(room, primitives);
    buildWindowAndGarden(room, primitives);
    buildWallSign(room, primitives);
    buildLoungeShelf(room, primitives);
    buildRelaxationCorner(room, primitives);
    const sofaReady = buildLoungeZone(room, primitives, mats);
    buildPlants(room, primitives);
    buildAtmosphereFixtures(room, primitives, mats);

    const lighting = createLighting(scene, renderer, mats);

    function resize() {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    const dayButton = document.querySelector('[data-mood="day"]');
    const softButton = document.querySelector('[data-mood="evening"]');
    const freeCamButton = document.querySelector('[data-cam-mode="free"]');
    const resetButton = document.querySelector('.reset-control');
    const sceneInstruction = document.querySelector('.scene-instruction');
    const xyzHud = document.querySelector('.xyz-hud');
    const xyzReadouts = {
      x: document.querySelector('[data-xyz-readout="x"]'),
      y: document.querySelector('[data-xyz-readout="y"]'),
      z: document.querySelector('[data-xyz-readout="z"]')
    };

    function updateMoodUI(mood) {
      const soft = mood === 'evening';
      lighting.setMood(mood);
      if (dayButton) {
        dayButton.classList.toggle('active', !soft);
        dayButton.setAttribute('aria-pressed', String(!soft));
      }
      if (softButton) {
        softButton.classList.toggle('active', soft);
        softButton.setAttribute('aria-pressed', String(soft));
      }
    }

    if (dayButton) dayButton.addEventListener('click', () => updateMoodUI('day'));
    if (softButton) softButton.addEventListener('click', () => updateMoodUI('evening'));

    if (document.documentElement.getAttribute('data-theme') === 'dark') {
      updateMoodUI('evening');
    }
    window.addEventListener('quietcorner:themechange', (event) => {
      const theme = event && event.detail ? event.detail.theme : 'light';
      updateMoodUI(theme === 'dark' ? 'evening' : 'day');
    });

    let freeCam = false;
    function setFreeCam(enabled) {
      freeCam = Boolean(enabled);
      if (freeCam) {
        controls.minPolarAngle = 0.02;
        controls.maxPolarAngle = Math.PI - 0.02;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        controls.minDistance = 0.25;
        controls.maxDistance = 60;
        controls.screenSpacePanning = true;
      } else {
        controls.minPolarAngle = 0.32;
        controls.maxPolarAngle = Math.PI * 0.48;
        controls.minAzimuthAngle = -Math.PI * 0.6;
        controls.maxAzimuthAngle = Math.PI * 0.6;
        controls.minDistance = 5;
        controls.maxDistance = 24;
        controls.screenSpacePanning = false;
      }
      controls.update();
      if (freeCamButton) {
        freeCamButton.classList.toggle('active', freeCam);
        freeCamButton.setAttribute('aria-pressed', String(freeCam));
      }
      if (xyzHud) {
        xyzHud.hidden = !freeCam;
      }
      if (sceneInstruction) {
        sceneInstruction.innerHTML = freeCam
          ? 'FREE XYZ: DRAG ORBIT · RIGHT-DRAG PAN · WASD + Q/E <b>✳</b>'
          : 'DRAG TO LOOK AROUND <b>↗</b>';
      }
    }

    if (freeCamButton) {
      freeCamButton.addEventListener('click', () => setFreeCam(!freeCam));
    }

    const keysDown = new Set();
    window.addEventListener('keydown', (e) => {
      if (!freeCam || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'q', 'e', 'c', ' ', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
        keysDown.add(k);
        resettingCamera = false;
      }
    });
    window.addEventListener('keyup', (e) => {
      keysDown.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => keysDown.clear());

    let hudMove = { x: 0, y: 0, z: 0 };
    document.querySelectorAll('.xyz-step').forEach((btn) => {
      const axis = btn.getAttribute('data-axis');
      const dir = Number(btn.getAttribute('data-dir')) || 0;
      const start = (e) => {
        if (!freeCam || !axis) return;
        e.preventDefault();
        resettingCamera = false;
        hudMove[axis] = dir;
      };
      const stop = () => {
        if (axis) hudMove[axis] = 0;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    });

    let resettingCamera = false;
    controls.addEventListener('start', () => {
      resettingCamera = false;
    });

    if (resetButton) {
      resetButton.addEventListener('click', () => {
        resettingCamera = true;
      });
    }

    const moveVec = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (freeCam) {
        const speed = (keysDown.has('shift') ? 10 : 5.5) * dt;
        moveVec.set(0, 0, 0);

        camera.getWorldDirection(camForward);
        camForward.y = 0;
        if (camForward.lengthSq() > 0.0001) camForward.normalize();
        else camForward.set(0, 0, -1);
        camRight.crossVectors(camForward, worldUp).normalize();

        if (keysDown.has('w') || keysDown.has('arrowup')) moveVec.addScaledVector(camForward, speed);
        if (keysDown.has('s') || keysDown.has('arrowdown')) moveVec.addScaledVector(camForward, -speed);
        if (keysDown.has('d') || keysDown.has('arrowright')) moveVec.addScaledVector(camRight, speed);
        if (keysDown.has('a') || keysDown.has('arrowleft')) moveVec.addScaledVector(camRight, -speed);
        if (keysDown.has('e') || keysDown.has(' ')) moveVec.y += speed;
        if (keysDown.has('q') || keysDown.has('c')) moveVec.y -= speed;

        if (hudMove.x) moveVec.x += hudMove.x * speed;
        if (hudMove.y) moveVec.y += hudMove.y * speed;
        if (hudMove.z) moveVec.z += hudMove.z * speed;

        if (moveVec.lengthSq() > 0) {
          camera.position.add(moveVec);
          controls.target.add(moveVec);
        }

        if (xyzReadouts.x) xyzReadouts.x.textContent = camera.position.x.toFixed(1);
        if (xyzReadouts.y) xyzReadouts.y.textContent = camera.position.y.toFixed(1);
        if (xyzReadouts.z) xyzReadouts.z.textContent = camera.position.z.toFixed(1);
      }

      if (resettingCamera) {
        const camBlend = 1 - Math.exp(-dt * 6);
        camera.position.lerp(CONFIG.camera.homePosition, camBlend);
        controls.target.lerp(CONFIG.camera.homeTarget, camBlend);
        if (
          camera.position.distanceToSquared(CONFIG.camera.homePosition) < 0.002 &&
          controls.target.distanceToSquared(CONFIG.camera.homeTarget) < 0.002
        ) {
          camera.position.copy(CONFIG.camera.homePosition);
          controls.target.copy(CONFIG.camera.homeTarget);
          resettingCamera = false;
        }
      }

      controls.update();
      lighting.update(dt, clock.elapsedTime);
      renderer.render(scene, camera);
    }

    animate();
    Promise.resolve(sofaReady).finally(() => {
      requestAnimationFrame(() => {
        if (loading) loading.classList.add('done');
      });
    });
  } catch (error) {
    console.error('Quiet Corner 3D scene failed to start:', error);
    if (errorBox) errorBox.hidden = false;
    if (loading) loading.classList.add('done');
  }
})();
