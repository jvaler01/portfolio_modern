import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createGalaxy } from "../src/scripts/entry/galaxy.js";
import { COUNT, HANDOFF_KEY, saveHandoff, consumeHandoff } from "../src/scripts/transit/handoff.js";
import { createTide } from "../src/scripts/menu/tide.js";
import { shortEnd, streamline } from "../src/scripts/menu/current.js";
import { rails, entrySpirals, sampleArms, frameTarget, peel, isSpiralArrival, leaveSpiral, enterFrame } from "../src/scripts/transit/spiral.js";

const box = {left: 0, top: 12, width: 390, height: 518};
const home = "https://portfolio.test/home", entry = "https://portfolio.test/";
function withGalaxy(run) {
  const gradient = {addColorStop() {}};
  const ctx = new Proxy({createRadialGradient: () => gradient}, {get: (o, k) => o[k] ?? (() => {})});
  const canvas = {getContext: () => ctx};
  const original = globalThis.document;
  try {
    globalThis.document = {createElement: () => ({getContext: () => ctx})};
    const galaxy = createGalaxy(canvas);
    galaxy.resize(box.width, box.height, 1);
    run(galaxy, entrySpirals.get(canvas));
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
}

test("all three live arms unwind before entering home; a real early click is not the settled pose", () => {
  withGalaxy((galaxy, spiral) => {
    const read = opening => sampleArms(spiral.project, box, 390, 844, opening);
    const fresh = read(0);
    galaxy.draw(2.3, false);
    const formed = read(0), seam = read(1);
    expect(new Set(rails.map(r => r.arm)).size).toBe(3);
    expect(fresh).not.toEqual(formed);
    expect(seam).not.toEqual(formed);
    expect(formed.length).toBe(COUNT);
    const store = new Map(), storage = {setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)};
    expect(saveHandoff(storage, entry, home, seam, 100)).toBe(true);
    const packet = consumeHandoff(storage, entry, home, "navigate", 101);
    expect(packet).toEqual(seam);
    expect(peel(0, .4)).toBe(0);
    expect(peel(1, .4)).toBe(1);
    expect(peel(.34, .94)).toBeGreaterThan(peel(.34, .08));
    expect(isSpiralArrival(entry, home, "navigate", packet)).toBe(true);
    expect(isSpiralArrival(home, entry, "navigate", packet)).toBe(false);
    expect(isSpiralArrival(entry, home, "back_forward", packet)).toBe(false);
    expect(isSpiralArrival(entry, home, "navigate", packet.map(([x,y])=>[x,y,0]))).toBe(false);
  });
});

function pen() {
  let line, matrix = [1,0,0,1,0,0];
  const paths = [], point = (x,y) => [x * matrix[0] + matrix[4], y * matrix[3] + matrix[5]];
  return new Proxy({paths, setTransform(...v) {matrix=v;}, beginPath() {line=[];},
    moveTo(x,y) {line=[point(x,y)];}, lineTo(x,y) {line.push(point(x,y));},
    stroke() {if (paths.at(-1) !== line) paths.push(line);}, createLinearGradient:()=>({addColorStop(){}}),
  }, {get:(o,k)=>o[k] ?? (()=>{})});
}

test("the two documents paint identical seam paths and meet the moving frame on desktop and mobile", () => {
  for (const [w,h] of [[1200,640],[390,590]]) withGalaxy((galaxy,spiral) => {
    galaxy.resize(w,h,1); galaxy.draw(2.4,false);
    const overlay=pen(), current=pen(), sky=pen(), rect={left:0,top:0,width:w,height:h};
    const field={dataset:{},getBoundingClientRect:()=>rect,querySelector(q) {
      return q==="[data-portrait]" ? {style:{}} : {getContext:()=>q==="[data-current]" ? current : sky};
    }};
    const tide=createTide(field,3.8); tide.resize(w,h,1);
    const outgoing=leaveSpiral(overlay,spiral,rect,w,h);
    outgoing.draw(1);
    const last=overlay.paths.splice(0), arrive=enterFrame(overlay,outgoing.seam,field,w,h);
    arrive(0);
    expect(overlay.paths.splice(0)).toEqual(last);
    for (const dt of [.01,.75]) {
      tide.draw(dt,false); arrive(1);
      const live=current.paths.splice(0).filter(p=>p.length===57);
      const landed=overlay.paths.splice(0);
      expect(live).toHaveLength(22);
      expect(landed).toHaveLength(live.length);
      landed.forEach((p,i)=>{
        const q=live[i], flip=p[0][0]>p.at(-1)[0];
        for (const [a,b] of [[p[0],flip?q.at(-1):q[0]],[p.at(-1),flip?q[0]:q.at(-1)]]) {
          expect(Math.hypot(a[0]-b[0],a[1]-b[1])).toBeLessThan(1e-8);
        }
      });
    }
  });
});

test("the pre-module frame uses the same packet without consuming it; static and reduced views stay usable", () => {
  const boot=readFileSync(new URL("../src/scripts/transit/prime-menu.js",import.meta.url),"utf8");
  withGalaxy((_,spiral)=>{
    const points=sampleArms(spiral.project,box,390,844,1);
    function run(mode, paused=false, reduced=false) {
      const bytes=JSON.stringify({from:entry,to:home,at:Date.now(),points});
      const ctx=pen(), canvas={getContext:()=>ctx}, dataset={}; let expire;
      const root={dataset,hasAttribute:()=>"spiralPreview" in dataset};
      const doc={documentElement:root,referrer:entry,querySelector:()=>canvas,currentScript:{dataset:{
        key:HANDOFF_KEY,ends:JSON.stringify(rails.map(r=>[r.end,r.ink]))}}};
      runInNewContext(boot,{document:doc,performance:{getEntriesByType:()=>[{type:mode}]},location:{href:home},
        sessionStorage:{getItem:k=>k===HANDOFF_KEY ? bytes : paused ? "1" : null},
        matchMedia:()=>({matches:reduced}),innerWidth:390,innerHeight:844,devicePixelRatio:1,
        URL,setTimeout:fn=>{expire=fn;}});
      return {ctx,dataset,expire,canvas};
    }
    const preview=run("navigate");
    expect(preview.ctx.paths).toHaveLength(22);
    expect("spiralPreview" in preview.dataset).toBe(true);
    preview.expire();
    expect("spiralPreview" in preview.dataset).toBe(false);
    expect(preview.canvas.width).toBe(1);
    for (const mode of ["back_forward","reload"]) expect(run(mode).ctx.paths).toHaveLength(0);
    expect(run("navigate",false,true).ctx.paths).toHaveLength(0);
    expect(run("navigate",true).ctx.paths).toHaveLength(0);
  });
});

test("every arriving filament lands on a live upper or lower thread, never the portrait pixels", () => {
  const world = 4.37, R = Math.min(box.width*.435,box.height*.448);
  const target = frameTarget(box.width, box.height, R, world);
  expect(rails.length).toBe(22);
  for (const rail of rails) {
    for (const u of [.015,.5,.985]) {
      const [x,y] = streamline(u, rail.lane, rail.sign, Math.min(1.6,box.width*.49/R),world);
      expect(target(u,rail.lane,rail.sign)).toEqual([box.width/2+R*shortEnd(x),box.height/2+R*y]);
    }
    const [,middle] = target(.5,rail.lane,rail.sign);
    expect(Math.sign(middle-box.height/2)).toBe(rail.sign);
  }
});
