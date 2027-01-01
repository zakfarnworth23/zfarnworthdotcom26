import React, { useEffect, useRef } from "react";

// The colour of the wall, and of the light on it, through the day.
const DAY = [
  [0, "#070b1a", "#3d62b4"],
  [5, "#0e0f24", "#6a6bc0"],
  [7, "#1f1626", "#ff9c78"],
  [9, "#242129", "#ffd6a0"],
  [13, "#2b2624", "#ffe6bd"],
  [16, "#231b1c", "#ffbe78"],
  [18.5, "#1f1018", "#ff8152"],
  [20.5, "#130d22", "#b0588f"],
  [22, "#070b1a", "#3d62b4"],
  [24, "#070b1a", "#3d62b4"],
];
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
const coloursAt = (hour) => {
  const next = Math.max(1, DAY.findIndex(([from]) => from > hour));
  const [a, b] = [DAY[next - 1], DAY[next]];
  const part = (hour - a[0]) / (b[0] - a[0]);
  return [1, 2].map((at) => rgb(a[at]).map((value, i) => value + (rgb(b[at])[i] - value) * part));
};

// Sunlight on a wall: through a window with blinds, past the leaves of a plant.
const SHADER = `precision highp float;
uniform vec2 size;uniform vec3 wall,glow;uniform float time,tall;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float box(vec2 p,vec2 b,float s){vec2 d=smoothstep(b+s,b-s,abs(p));return d.x*d.y;}
float leaf(vec2 p,vec2 at,float turn,float l,float w,float s){p-=at;float c=cos(turn),n=sin(turn);p=vec2(c*p.x+n*p.y,-n*p.x+c*p.y);float t=clamp(p.x/l,0.,1.);float half_=w*sin(3.1416*pow(t,.75));return smoothstep(s,-s,abs(p.y)-half_)*step(0.,p.x)*step(p.x,l);}
void main(){
vec2 u=gl_FragCoord.xy/size.y;float wide=size.x/size.y;
vec2 c=mix(vec2(wide*.69,.56),vec2(wide*.56,.70),tall);
vec2 p=u-c;if(tall>.5)p*=1.45;
p=vec2(p.x+p.y*.34,p.y-p.x*.17);
float soft=.012+.02*smoothstep(-.3,.5,-p.y);
float w=box(p,vec2(.47,.37),soft*1.5);
w*=1.-.93*smoothstep(.014+soft,.014-soft*.3,abs(p.x));
w*=1.-.93*smoothstep(.012+soft,.012-soft*.3,abs(p.y+.02));
float slats=.5+.5*sin((p.y+.006*sin(time*.23))*78.);
w*=mix(1.,smoothstep(.12,.62,slats),.80);
float sway=sin(time*.5)*.035+sin(time*.83+1.)*.018;
float shade=0.;vec2 root=vec2(.40,-.46);
for(int i=0;i<9;i++){float f=float(i);float a=1.02+f*.19+sway*(1.+.25*f)*(mod(f,2.)*.6+.7);float far=.10+.055*f-.018*mod(f,3.);vec2 at=root+vec2(cos(1.95+sway*.6),sin(1.95+sway*.6))*far*1.25;shade=max(shade,leaf(p,at,a+(mod(f,2.)<.5?-.72:.95),.30-.012*f,.040,soft*.8));}
float stalk=smoothstep(.008+soft*.5,.0,abs(dot(p-root,vec2(sin(1.95+sway*.6),-cos(1.95+sway*.6)))))*step(length(p-root),.72);
w*=1.-.90*max(shade,stalk*.8);
float cloud=.90+.10*sin(time*.17)+.06*(noise(u*1.6+time*.03)-.5);
vec3 col=wall*(.62+.55*u.y+.35*exp(-1.6*dot(u-c,u-c)));
col+=glow*wall*1.5*exp(-2.2*dot(u-c,u-c));
col+=glow*w*.82*cloud*(1.-.28*length(p));
col*=.985+.03*noise(gl_FragCoord.xy*.35);
col+=(hash(gl_FragCoord.xy+fract(time))-.5)*.018;
gl_FragColor=vec4(col,1.);}`;

/** `hour` is the time of day, such as 14.5. */
export default function WindowLight({ hour }) {
  const box = useRef(null);
  const now = useRef(hour);
  now.current = hour;
  useEffect(() => {
    const canvas = box.current;
    const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const make = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, "attribute vec2 at;void main(){gl_Position=vec4(at,0.,1.);}"));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "at");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
    const spot = (name) => gl.getUniformLocation(program, name);
    const [size, wall, glow, time, tall] = ["size", "wall", "glow", "time", "tall"].map(spot);

    const draw = (seconds) => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      // Soft light needs no more detail than this, and it saves the battery.
      const scale = Math.min(1, 1100 / Math.max(width, height));
      const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const [dark, light] = coloursAt(now.current);
      gl.uniform2f(size, w, h);
      gl.uniform3fv(wall, dark);
      gl.uniform3fv(glow, light);
      gl.uniform1f(time, seconds);
      gl.uniform1f(tall, width < height ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.drawn = "";
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    const play = (at) => {
      frame = requestAnimationFrame(play);
      if (at - last < 40) return;
      last = at;
      draw(at / 1000);
    };
    // Only moves while it can be seen.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(play);
    });
    watch.observe(canvas);
    const resized = new ResizeObserver(() => draw(still ? 4 : performance.now() / 1000));
    resized.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      resized.disconnect();
    };
  }, []);
  const [dark, light] = coloursAt(hour).map((colour) => `rgb(${colour.map((value) => Math.round(value * 255))})`);
  return (
    <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(70% 70% at 72% 40%, color-mix(in srgb, ${light} 34%, ${dark}), ${dark})` }}>
      <canvas ref={box} className="w-full h-full opacity-0 data-[drawn]:opacity-100 transition-opacity duration-700" />
    </div>
  );
}
