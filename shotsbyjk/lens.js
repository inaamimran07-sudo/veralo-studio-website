/* The hero lens, drawn live. It follows the pointer, and pressing it fires the shutter. Falls back to img/lens.webp. */
(function () {
  const box = document.getElementById('lens'), cv = box.querySelector('canvas');
  const gl = cv.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: /still/.test(location.search)});
  if (!gl) return;
  const FS = `
precision highp float;
uniform vec2 res,ptr;uniform float iris,time,flash,has;uniform sampler2D pic;
const float PI=3.14159265;
float ring(float r,float a,float w){return smoothstep(w,0.,abs(r-a));}
float hash(float n){return fract(sin(n*91.7)*4373.5);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// soft light reflected on brushed metal rings
float sheen(float a,float o){return pow(abs(cos(a-o)),14.)+.55*pow(abs(cos(a-o-1.25)),30.);}
void main(){
  vec2 p=(gl_FragCoord.xy/res*2.-1.)*1.02;
  float r=length(p),a=atan(p.y,p.x),px=2.4/res.x;
  float la=1.05+ptr.x*.5-ptr.y*.25;
  vec3 c=vec3(0.);
  // outer barrel with grip ridges
  float rid=.5+.5*cos(a*150.);
  vec3 grip=vec3(.018,.022,.03)+vec3(.13,.15,.19)*smoothstep(.45,.95,rid)*(.25+1.3*sheen(a,la));
  c=mix(c,grip,step(.9,r));
  // machined metal rings
  vec3 metal=vec3(.022,.027,.036)+vec3(.30,.35,.42)*sheen(a,la)*(.75+.25*hash(floor(r*420.)));
  c=mix(c,metal,step(.86,r)*step(r,.9));
  c+=vec3(.85,.92,1.)*(ring(r,.9,px*2.)*.7+ring(r,.862,px*1.5)*.5)*(.12+sheen(a,la));
  // printed ring (lettering sits on top in SVG)
  vec3 face=vec3(.016,.019,.026)+vec3(.06,.07,.09)*sheen(a,la+.2);
  c=mix(c,face,step(.66,r)*step(r,.86));
  c+=vec3(.03,.55,1.)*ring(r,.668,.007)*1.25+vec3(.0,.22,.55)*ring(r,.668,.045)*.5;
  // stepped inner barrel
  if(r<.66){
    float s=floor(r*46.);
    vec3 step_=vec3(.012,.015,.021)+vec3(.05,.065,.09)*sheen(a,la+.5)*mod(s,2.);
    c=step_*smoothstep(.40,.66,r)*1.5;
    // looking through the opening: JK's photo, gently bent by the glass
    vec2 q=p-ptr*.02;float d=length(q);
    vec3 deep=mix(vec3(.02,.30,.72),vec3(.004,.018,.06),smoothstep(0.,.5,d));
    vec2 uv=q/.645*(.90+.10*d*d/.42);uv.y=-uv.y;
    vec3 shot=texture2D(pic,uv*.5+.5).rgb;
    shot=pow(shot,vec3(1.12))*mix(1.,.34,smoothstep(.40,.645,d));
    deep=mix(deep,shot,has);
    deep+=vec3(.7,.9,1.)*flash*exp(-d*d*4.);
    // iris: nine curved blades
    float N=9.,R=mix(.0,.74,iris);
    float edge=-1.,best=-10.,sec=0.;
    for(int i=0;i<9;i++){
      float t=float(i)*2.*PI/N+iris*.9+.2;
      vec2 n=vec2(cos(t),sin(t));vec2 tn=vec2(-n.y,n.x);
      float u=dot(p,tn);
      float v=dot(p,n)-R*cos(PI/N)-u*.16+u*u*.25*iris;
      if(v>best){best=v;sec=float(i);}
    }
    float open=smoothstep(px*1.5,-px*1.5,best);
    float ph=sec*2.*PI/N;
    vec3 blade=vec3(.030,.038,.052)+vec3(.13,.17,.23)*pow(.5+.5*cos(ph+iris-la),3.);
    blade*=.55+.45*smoothstep(.0,.2,best);
    blade+=vec3(.25,.6,1.)*smoothstep(.011,.0,best)*(.35+.5*(.5+.5*cos(ph-la)));
    // blade overlaps
    float t2=sec*2.*PI/N+iris*.9+.2;vec2 n2=vec2(cos(t2),sin(t2));
    float u2=dot(p,vec2(-n2.y,n2.x));
    blade*=.72+.5*smoothstep(-.35,.35,u2);
    float zone=smoothstep(.632,.622,r);
    c=mix(c,mix(blade,deep,open),zone);
    c+=vec3(.5,.65,.85)*ring(r,.627,px*1.6)*.5*(.2+sheen(a,la));
    // coating reflections on the front element
    vec2 e=p-vec2(-.30,.36)-ptr*vec2(.13,.11);e=rot(.72)*e;
    float win=smoothstep(.215,.19,abs(e.x))*smoothstep(.085,.066,abs(e.y+e.x*e.x*.7));
    c+=vec3(.42,.72,1.)*win*(.10+.16*smoothstep(-.2,.2,e.x));
    vec2 g=p-vec2(.34,-.38)+ptr*vec2(.16,.13);
    c+=vec3(.42,.22,1.)*smoothstep(.13,.0,length(g*vec2(1.,1.25)))*.20;
    vec2 h=p-vec2(.10,-.12)+ptr*vec2(.09,.07);
    c+=vec3(.05,.75,.95)*smoothstep(.062,.05,length(h))*.16;
    float arc=ring(length(p-ptr*.02),.598,.018)*smoothstep(.2,1.,cos(a-la-.35));
    c+=vec3(.55,.8,1.)*arc*.5;
    float arc2=ring(length(p+ptr*.015),.605,.024)*smoothstep(.55,1.,cos(a-la-3.4));
    c+=vec3(.1,.45,1.)*arc2*.55;
    c+=vec3(.01,.03,.07)*smoothstep(.6,.1,length(p-vec2(-.3,.4)));
  }
  float alpha=smoothstep(1.,1.-px*2.,r);
  // the barrel falls into shadow at the lower right
  c*=mix(1.,r<.63?.88:.62,smoothstep(-.3,1.1,dot(p,normalize(vec2(.6,-.8)))));
  c=pow(max(c,0.),vec3(.88));
  gl_FragColor=vec4(c*alpha,alpha);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return;
  gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p');
  const loc = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['res', 'ptr', 'iris', 'time', 'flash', 'has'].forEach(k => U[k] = gl.getUniformLocation(P, k));

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0, y = 0, tx = 0, ty = 0, iris = .9, shot = performance.now() / 1000 - 1, visible = true, queued = false;
  // The photos seen through the lens. The next one is swapped in while the blades are shut.
  const pics = JK.lens.map(id => 'img/lens/' + id + '.webp'); let at = -1, ready = null, has = 0;
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 20, 50]));
  function load(i) { const im = new Image(); im.onload = () => { ready = {im, i}; if (at < 0) { swap(); kick(); } }; im.src = pics[i % pics.length]; }
  function swap() {
    if (!ready) return; at = ready.i; has = 1;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, ready.im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    ready = null; load(at + 1);
  }
  let swapped = true;
  function size() {
    const w = Math.min(1500, Math.round(box.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    if (cv.width !== w) { cv.width = cv.height = w; gl.viewport(0, 0, w, w); }
  }
  function frame(now) {
    queued = false;
    const t = now / 1000; x += (tx - x) * .07; y += (ty - y) * .07;
    const base = .93 + .05 * Math.sin(t * .6);
    if (!swapped && t - shot > .12) { swapped = true; swap(); }
    if (!calm && has && ready && t - shot > 4.6 && !document.documentElement.classList.contains('intro-on')) fire();
    const s = t - shot; let k = 1, f = 0;
    if (s < .75) { k = s < .11 ? 1 - s / .11 : s < .2 ? 0 : 1 - Math.pow(1 - (s - .2) / .55, 3); f = s > .2 ? Math.max(0, 1 - (s - .2) / .4) : 0; }
    iris = (calm ? .96 : base) * k;
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.ptr, x, y);
    gl.uniform1f(U.iris, Math.max(0, iris)); gl.uniform1f(U.time, t); gl.uniform1f(U.flash, f * .8); gl.uniform1f(U.has, has);
    gl.drawArrays(gl.TRIANGLES, 0, 3); box.classList.add('gl');
    if (!calm || s < .8) kick();
  }
  function kick() { if (!queued && visible && !document.hidden) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('pointermove', e => { const b = box.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / b.width)); ty = Math.max(-1, Math.min(1, -(e.clientY - b.top - b.height / 2) / b.height)); }, {passive: true});
  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', kick);
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; kick(); }).observe(box);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); visible = false; box.classList.remove('gl'); });
  function fire() { shot = performance.now() / 1000; swapped = !ready; kick(); }
  window.jkShutter = fire;
  document.getElementById('shutter').addEventListener('click', fire);
  size(); load(0); kick();
})();
