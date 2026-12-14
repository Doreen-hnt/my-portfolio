// The monogram is built from a stack of bevelled D-shaped sections.
(() => {
  const canvas = document.querySelector('#monogram');
  const poster = document.querySelector('.poster');
  const hint = document.querySelector('.hint');
  const root = document.documentElement;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return;

  const vertex = `
    attribute vec3 position;
    attribute vec3 normal;
    attribute vec2 surface;
    uniform vec3 angles;
    uniform float opening;
    varying vec3 vNormal, vPoint;
    varying vec2 vSurface;
    mat2 turn(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }
    vec3 rotate(vec3 p) {
      p.xz = turn(angles.x) * p.xz;
      p.yz = turn(angles.y) * p.yz;
      p.xy = turn(angles.z) * p.xy;
      return p;
    }
    void main() {
      vec3 p = position;
      p.z += surface.y * opening;
      vPoint = rotate(p);
      vNormal = rotate(normal);
      vSurface = surface;
      gl_Position = vec4(vPoint.xy * .686, -vPoint.z * .3, 1. - vPoint.z * .145);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec3 vNormal, vPoint;
    varying vec2 vSurface;
    const vec3 lime = vec3(.73, 1., .015);
    float band(float dist, float width) {
      return exp(-abs(dist) / width);
    }
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vec3(0.,0.,6.9) - vPoint);
      vec3 R = reflect(-V, N);
      float rim = pow(1. - abs(dot(V,N)), 2.);
      float u = vSurface.x;
      float z = vSurface.y;
      float face = smoothstep(.972, .999, abs(z));
      float edge = min(1., abs(u));
      float x = vPoint.x, y = vPoint.y;
      float strip = R.x * .64 + R.y + .22 * R.z + .16 * y;
      float spec = band(strip-.28,.10) + .64 * band(strip+.63,.055);
      float beam = y - .42*x + .17*sin(3.*x) + .25*R.x;
      float reflection = band(beam-.65,.24) + .88*band(beam+.68,.18);
      float light = clamp(.43 + .35*N.y + .2*N.x, .1, 1.);
      float bevel = smoothstep(.907,.997,edge);
      float border = band(edge-.916,.018);
      float grooves = .55 + .45 * cos(u * 102.);
      float glass = .09 + .64*reflection + .25*light + .2*sin(x*3. + y*2. + R.y*2.);
      float front = glass + .07*grooves + .20*edge + .17*band(beam-.58,.052);
      float shaft = .035 + .20 * light + .23*reflection + .18*band(z+.57,.29);
      float value = mix(shaft,front,face);
      float shine = .35*spec + .3*reflection + .26*rim;
      value += bevel * (.055 + shine) + border*.32;
      value *= .69 + .31*smoothstep(-.8,.7,z);
      vec3 ink = vec3(.022,.031,.023);
      vec3 color = ink + lime * pow(max(value,0.),1.55);
      color += vec3(.84,.97,.56) * (pow(spec,3.) * (.12 + bevel*.54)
               + .17*border + .26*pow(rim,2.) + .3*pow(max(0.,value-.79),2.));
      gl_FragColor = vec4(color,1.);
    }
  `;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const angles = gl.getUniformLocation(program, 'angles');
  const opening = gl.getUniformLocation(program, 'opening');

  // Each point stores a pair of corresponding positions on the outer and inner contours.
  const contour = [];
  function arc(x, y, radius, innerX, innerY, innerR, start, end, steps) {
    for (let i = 0; i <= steps; i++) {
      const a = start + (end - start) * i / steps;
      const nx = Math.cos(a), ny = Math.sin(a);
      contour.push([x + nx * radius, y + ny * radius,
                    innerX + nx * innerR, innerY + ny * innerR, nx, ny]);
    }
  }
  const half = Math.PI / 2;
  arc(-.8, .89, .11, -.32, .465, .045, Math.PI, half, 7);
  arc(-.06, 0, 1, -.06, 0, .51, half, -half, 58);
  arc(-.8, -.89, .11, -.32, -.465, .045, -half, -Math.PI, 7);
  const vertices = [], indices = [];
  const layers = 19;
  for (let layer = layers - 1; layer >= 0; layer--) {
    const depth = 2 * layer / (layers - 1) - 1;
    const steps = [];
    // Profile travels across the face, around the outer lip and back through the aperture.
    for (const [side, top, start] of [[-1,1,Math.PI],[1,1,half],[1,-1,0],[-1,-1,-half]]) {
      for (let k = 0; k <= 2; k++) {
        const a = start - k * half / 2;
        steps.push([.918 * side + .082 * Math.cos(a), .004*top + .016*Math.sin(a), Math.cos(a), Math.sin(a)]);
      }
    }
    const offset = vertices.length / 8;
    for (const [i, [ox, oy, ix, iy, nx, ny]] of contour.entries()) {
      for (const [j, [u, dz, radial, nz]] of steps.entries()) {
        const t = u * .5 + .5;
        vertices.push(ix + (ox-ix)*t, iy + (oy-iy)*t, depth*.39 + dz,
                      nx * radial, ny * radial, nz, u, depth);
        const first = offset + i*steps.length, next = offset + ((i+1)%contour.length)*steps.length;
        const k = (j+1)%steps.length;
        indices.push(first+j, next+j, next+k, first+j, next+k, first+k);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  for (const [name, size, offset] of [['position',3,0],['normal',3,12],['surface',2,24]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, 32, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  canvas.hidden = false;
  canvas.tabIndex = 0;
  let quality = Math.min(1.25, devicePixelRatio);
  function resize() {
    const size = Math.min(880, Math.round(canvas.clientWidth * quality));
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
  }
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  let drag = null, rotation = 0, target = 0;
  let visible = true, frame, last = 0, elapsed = 0, slow = 0;
  let onDemand = false;
  const introEnabled = root.classList.contains('intro');
  const reduced = () => root.classList.contains('still');
  function draw(now) {
    frame = null;
    if (!visible || document.hidden) return;
    if (!reduced() && !onDemand && last && now - last < 1000/60 - 2) {
      start();
      return;
    }
    const dt = last ? Math.min(160, now - last) : 16;
    last = now;
    if (!onDemand && !reduced()) {
      slow = dt > 23 ? slow + 1 : Math.max(0, slow - .5);
      if (slow >= 4) {
        if (quality > .9) {
          quality = Math.max(.9, quality * .72);
          resize();
        } else {
          onDemand = true;
        }
        slow = 0;
      }
    }
    const paused = reduced();
    if (!paused) elapsed += dt / 1000;
    const ease = paused || onDemand ? 1 : 1 - Math.exp(-dt / 135);
    mouseX += (targetX - mouseX)*ease;
    mouseY += (targetY - mouseY)*ease;
    rotation += (target - rotation)*ease;
    const t = paused || onDemand ? 0 : elapsed;
    const intro = paused || onDemand || !introEnabled ? 0 : Math.pow(Math.max(0,1-t/1.5), 4);
    const yaw = .48 + rotation + .092*Math.sin(t*.72) + (paused ? 0 : mouseX*.20);
    const pitch = -.23 + .095*Math.sin(t*.87) + (paused ? 0 : mouseY*.24);
    const roll = .30 + .058*Math.sin(t*.64) - intro*.4;
    gl.uniform3f(angles, yaw+intro*.95, pitch, roll);
    gl.uniform1f(opening, intro*.43 + .019*(1-Math.cos(t*1.6)));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    // On devices missing repeated frames, render on demand until interaction resumes.
    if (!paused && !onDemand) start();
  }
  function start() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function turn(value) {
    target = value;
    canvas.setAttribute('aria-valuenow', Math.round(Math.atan2(Math.sin(target),Math.cos(target))*180/Math.PI));
    start();
  }
  canvas.addEventListener('keydown', event => {
    const deltas = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1};
    if (event.key in deltas) turn(target + deltas[event.key]*Math.PI/12);
    else if (event.key === 'Home') turn(-Math.PI);
    else if (event.key === 'End') turn(Math.PI);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, angle: target };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  window.addEventListener('pointermove', event => {
    if (!event.isPrimary || !visible) return;
    if (drag) turn(drag.angle + (event.clientX - drag.x)*5/canvas.clientWidth);
    else if (!onDemand && event.pointerType === 'mouse') {
      targetX = event.clientX / innerWidth * 2 - 1;
      targetY = event.clientY / innerHeight * 2 - 1;
      if (!reduced() && !onDemand) start();
    }
  }, {passive:true});
  canvas.addEventListener('webglcontextlost', () => {
    visible = false;
    canvas.hidden = hint.hidden = true;
    poster.hidden = false;
  });
  document.addEventListener('visibilitychange', start);
  document.addEventListener('motionchange', start);
  new ResizeObserver(() => {resize(); start();}).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    start();
  }).observe(canvas);
  resize();
  draw(performance.now());
  poster.hidden = true;
  hint.hidden = false;
})();
