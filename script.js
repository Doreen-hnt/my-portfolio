const root = document.documentElement;
const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelector('#year').textContent = new Date().getFullYear();

function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (event.target !== menu && !nav.contains(event.target)) setMenu(false);
});
menu.hidden = false;

function setMotion(enabled) {
  root.classList.toggle('still', !enabled);
  if (!enabled) {
    root.classList.remove('intro');
    for (const element of document.querySelectorAll('.entered')) element.classList.remove('entered');
  }
  motion.setAttribute('aria-pressed', enabled);
  motion.title = enabled ? 'Приостановить анимацию' : 'Включить анимацию';
  document.dispatchEvent(new Event('motionchange'));
}
setMotion(!reduced.matches);
motion.hidden = false;
motion.addEventListener('click', () => setMotion(root.classList.contains('still')));
reduced.addEventListener('change', () => setMotion(!reduced.matches));
try {
  if (!sessionStorage.getItem('doreen-visited') && !location.hash && !reduced.matches) {
    root.classList.add('intro');
    sessionStorage.setItem('doreen-visited','1');
  }
} catch { /* Storage is optional in private browsing. */ }

for (const visual of document.querySelectorAll('.visual')) {
  const devices = visual.querySelector('.devices');
  function selectDevice(device) {
    const mobile = device === 'mobile';
    visual.dataset.device = device;
    visual.querySelector('.preview-desktop').hidden = mobile;
    visual.querySelector('.preview-mobile').hidden = !mobile;
    for (const option of devices.children) {
      option.setAttribute('aria-pressed', option.dataset.device === device);
    }
  }
  devices.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) selectDevice(button.dataset.device);
  });
  if (matchMedia('(max-width: 740px)').matches) selectDevice('mobile');
  devices.hidden = false;
}

const simulator = document.querySelector('.simulator');
const service = simulator.querySelector('select');
const send = simulator.querySelector('button');
const statusTitle = simulator.querySelector('strong');
const statusCopy = simulator.querySelector('.notification p');
send.addEventListener('click', () => {
  const choice = service.value;
  send.disabled = service.disabled = true;
  simulator.dataset.state = 'sending';
  statusTitle.textContent = 'Обрабатываю заявку…';
  statusCopy.textContent = choice;
  setTimeout(() => {
    simulator.dataset.state = 'done';
    statusTitle.textContent = 'Telegram · Новая заявка';
    statusCopy.textContent = 'Анна · ' + choice + ' · Связаться после 15:00';
    send.firstChild.nodeValue = 'Повторить ';
    send.disabled = service.disabled = false;
  }, root.classList.contains('still') ? 150 : 1350);
});
service.addEventListener('change', () => {
  delete simulator.dataset.state;
  statusTitle.textContent = 'Telegram';
  statusCopy.textContent = 'Здесь появится заявка';
  send.firstChild.nodeValue = 'Запустить демо ';
});
document.querySelector('#try-demo').hidden = false;
simulator.hidden = false;

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!root.classList.contains('still')) entry.target.classList.add('entered');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -3% 0px'});
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}

for (const element of document.querySelectorAll('.magnet, .visual')) {
  const magnet = element.classList.contains('magnet');
  element.addEventListener('pointermove', event => {
    if (!finePointer.matches || root.classList.contains('still')) return;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    if (magnet) {
      element.style.setProperty('--mx', x*15 + 'px');
      element.style.setProperty('--my', y*12 + 'px');
    } else {
      element.style.setProperty('--tilt', 'rotateX('+(-y*6)+'deg) rotateY('+x*7+'deg)');
    }
  });
  element.addEventListener('pointerleave', () => {
    for (const name of ['--mx','--my','--tilt']) element.style.removeProperty(name);
  });
}

const progress = document.querySelector('.progress');
const sculpture = document.querySelector('.sculpture');
const sections = Array.from(nav.children, link => document.querySelector(link.hash));
const contact = document.querySelector('#contact');
const clamp = n => Math.max(0, Math.min(1, n));
let scrollFrame, previous = scrollY, speed = 0, scrollRatio = 0, heroRatio = 0;
function measure() {
  scrollFrame = null;
  scrollRatio = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight));
  heroRatio = clamp(scrollY / innerHeight);
  speed = Math.min(1, speed + Math.abs(scrollY - previous) / 270);
  previous = scrollY;
  const edge = innerHeight * .42;
  let active = -1;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= edge) active = index;
  });
  const atContact = contact.getBoundingClientRect().top <= edge || scrollRatio >= .995;
  for (const [i, link] of Array.from(nav.children).entries()) {
    if (active === i && !atContact) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  progress.style.transform = 'scaleX(' + scrollRatio + ')';
  sculpture.style.setProperty('--depth', heroRatio * 58 + 'px');
}
function scheduleMeasure() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(measure);
}
window.addEventListener('scroll', scheduleMeasure, {passive:true});
new ResizeObserver(scheduleMeasure).observe(document.body);
measure();

// A slowly twisting ribbon spans the viewport. Pointer falloff only bends nearby strands.
function createFlow() {
  const canvas = document.querySelector('#flow');
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return;
  let width, height, density, mobile, frame, last = 0, time = 0;
  let x = -500, y = 0, tx = x, ty = y, force = 0, strength = 0;
  let lag = 0, quality = 1, light;
  const frameTime = 1000 / 60;
  const sparks = Array.from({length: 110}, (_,i) => ({
    x: (i * .61803) % 1, y: (i * .41421) % 1, size: .5 + i%4*.21
  }));
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    mobile = width <= 740;
    density = Math.min(devicePixelRatio, mobile ? 1.35 : 1.15, 1600 / width) * quality;
    canvas.width = width * density;
    canvas.height = height * density;
    ctx.setTransform(density,0,0,density,0,0);
    light = ctx.createLinearGradient(0,0,width,0);
    light.addColorStop(0,'rgba(166,198,112,.09)');
    light.addColorStop(.28,'rgba(173,209,111,.035)');
    light.addColorStop(.63,'rgba(199,244,105,.21)');
    light.addColorStop(1,'rgba(198,255,48,.29)');
    ctx.strokeStyle = light;
    ctx.lineWidth = .8;
    start();
  }
  function pointer(e) {
    tx = e.clientX;
    ty = e.clientY;
    strength = 1;
  }
  window.addEventListener('pointermove',pointer,{passive:true});
  window.addEventListener('pointerdown',pointer,{passive:true});
  window.addEventListener('pointerup',e => {if (e.pointerType !== 'mouse') strength = 0;});
  document.addEventListener('pointerleave',() => { strength = 0; });
  window.addEventListener('pointercancel',() => { strength = 0; });
  function start() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = null;
    const paused = root.classList.contains('still');
    if (!paused) start();
    if (!paused && now-last < frameTime-2) return;
    const dt = Math.min(now-last,75);
    last = now;
    // Spend fewer pixels and paths per frame under sustained load.
    lag = dt > 21 ? lag + 1 : Math.max(0, lag - .5);
    if (lag >= 8 && quality > .65) {
      quality = Math.max(.65, quality - .18);
      lag = 0;
      resize();
    }
    const blend = 1 - Math.exp(-dt/145);
    x += (tx-x)*blend;
    y += (ty-y)*blend;
    force += (strength-force)*blend;
    speed *= .9;
    time += paused ? 0 : dt * (.00038 + speed*.001);
    const top = 1 - clamp(heroRatio*1.7);
    const count = Math.round((mobile ? 25 : 39) * quality);
    const level = height * (.53 + (mobile ? .24 : .095)*top + .22*Math.sin(scrollRatio*10));
    const spread = Math.min(width*.36,height*.36);
    ctx.clearRect(0,0,width,height);
    const points = Math.ceil(width / (mobile ? 10 : 16) * quality);
    const pulse = (time*.22)%1.3;
    const phaseOffset = time*.58 + scrollRatio*7;
    const radius = mobile ? 9000 : 28000;
    const bend = !paused && force > .01;
    ctx.fillStyle = '#c9ff4f';
    for (let j = 0; j < count; j++) {
      const spark = j%6 === 1 ? Math.round(((pulse+j*.137)%1.3)*points) : -1;
      const row = j/(count-1)-.5;
      ctx.globalAlpha = (.52 + .44*Math.cos(row*4)) * (.44 + .56*top);
      ctx.beginPath();
      for (let k=0; k<=points; k++) {
        const u = k/points, px = u*width;
        const phase = u*6 + phaseOffset;
        let py = level + spread*(.38*Math.sin(phase + 2.4 + row*2.7)
          + .28*Math.sin(phase*1.67 - time - row*1.6) + row*.55 - (u-.5)*.49);
        if (bend) {
          const dist = ((x-px)**2+(y-py)**2) / radius;
          if (dist < 6) py += force * (py-y)*1.34*Math.exp(-dist);
        }
        ctx.lineTo(px,py);
        if (k === spark) ctx.fillRect(px,py,2,2);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#d7ffa2';
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      ctx.globalAlpha = (.24 + .19*Math.sin(i+time*2))*(.5+.5*top);
      ctx.fillRect(s.x*width,(s.y*height+height+9*Math.sin(time+i)-scrollRatio*90)%height,s.size,s.size);
    }
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('motionchange',start);
  document.addEventListener('visibilitychange',start);
  resize();
}
createFlow();
