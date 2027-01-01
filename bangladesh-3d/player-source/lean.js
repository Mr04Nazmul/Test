// What a phone need not hold twice. An iPhone closes a page that takes too much
// memory and opens it anew, so once a picture is on the graphics chip the copy
// it was made from is let go, and grey pictures take no room for colours.
// Nothing here changes a single point of what is drawn.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import small from "./phone.json" with { type: "json" };
import webp from "./webp.json" with { type: "json" };

// A phone gets the largest pictures at half their size (scan/phone.py): on its
// screen nobody can tell, and it is a quarter of the memory.
export const phone = typeof matchMedia !== "undefined" && matchMedia("(pointer:coarse)").matches;
if (phone) {
  const has = new Map(small.map((n) => ["./" + n, "./phone/" + n]));
  // The same pictures in the same size, in half as many bytes: he waits less.
  for (const n of webp) has.set("./" + n, "./phone/" + n.replace(/\.\w+$/, ".webp"));
  T.DefaultLoadingManager.setURLModifier((u) => has.get(u) || has.get("./" + u) || u);
}

// When Safari closes the page for want of memory it opens it anew without a word.
// While he plays a mark is kept, and wiped away whenever the game is left in the
// ordinary way: a mark still there means it was closed. Then the game asks for less.
const MARK = "rupnagar-awake", TIGHT = "rupnagar-light", TRIED = "rupnagar-light-tried";
export const tight = (() => {
  if (!phone) return 0;
  try {
    let n = localStorage.getItem(TIGHT);
    // What an earlier game, which took more memory, had asked for counts half.
    if (n === null) { n = +localStorage.getItem("rupnagar-tight") ? 1 : 0; localStorage.setItem(TIGHT, n); localStorage.removeItem("rupnagar-tight"); }
    n = +n || 0; const at = +localStorage.getItem(MARK) || 0;
    localStorage.removeItem(MARK);
    if (at && Date.now() - at < 90000) { n = Math.min(2, n + 1); localStorage.setItem(TIGHT, n); }
    return n;
  } catch { return 0; }
})();
export function awake() {
  if (!phone) return;
  const note = () => { try { if (document.hidden) localStorage.removeItem(MARK); else localStorage.setItem(MARK, Date.now()); } catch {} };
  note(); setInterval(note, 5000);
  // Six minutes without trouble, and next time it may have more again. Twice at most:
  // a phone that closes it every time is left in peace.
  if (tight) setTimeout(() => { try { const t = +localStorage.getItem(TRIED) || 0; if (t < 2) { localStorage.setItem(TRIED, t + 1); localStorage.setItem(TIGHT, tight - 1); } } catch {} }, 360000);
  document.addEventListener("visibilitychange", note);
  addEventListener("pagehide", () => { try { localStorage.removeItem(MARK); } catch {} });
}

// ---- pictures packed for the graphics chip (astc.worker.js) --------------------
let hands = null, asked = 0, resting = 0;
/** How often a picture came back empty, and how many are shown unpacked for it. */
export const lost = { empty: 0, plain: 0 };
const queue = [], waiting = new Map();
/** Can this phone do it? Asked once, before any picture is drawn. */
export function chip(renderer) {
  try {
    if (!phone || !renderer.extensions.has("WEBGL_compressed_texture_astc") || typeof OffscreenCanvas === "undefined" || !window.createImageBitmap || !new OffscreenCanvas(1, 1).getContext("2d")) return;
    hands = Array.from({ length: Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, () => {
      const w = new Worker(new URL("./astc.worker.js", import.meta.url), { type: "module" }), h = { w, job: null };
      w.onmessage = ({ data }) => { const j = h.job; h.job = null; if (data.error) failed(j, data.error); else packedAs(j, data.mips); next(); };
      w.onerror = () => { const j = h.job; hands = hands.filter((o) => o !== h); w.terminate(); if (j) failed(j, "worker"); if (!hands.length) { hands = null; queue.splice(0).forEach(plainly); } else next(); };
      return h;
    });
  } catch { hands = null; }
}
function next() {
  for (const h of hands || []) {
    if (h.job || !queue.length) continue;
    const j = (h.job = queue.shift());
    createImageBitmap(j.image).then((bitmap) => h.w.postMessage({ id: ++asked, bitmap, w: j.w, h: j.h, flip: j.flip ??= j.t.flipY, srgb: j.t.colorSpace === T.SRGBColorSpace }, [bitmap]))
      .catch((e) => { h.job = null; failed(j, String(e)); next(); });
  }
}
/** All that has been asked for so far is packed. */
export const packing = () => hands ? resting + queue.length + hands.filter((h) => h.job).length : 0;
export const settled = async () => { while (packing()) await new Promise((r) => setTimeout(r, 60)); };
const users = (j) => j.source.users ?? [j.t];
// It is tried again a little later, when there may be room. If that does not help
// the picture is shown as it came, which needs no canvas at all.
function failed(j, why) {
  lost.empty++; j.tries = (j.tries || 0) + 1;
  if (hands && j.tries < 4) { resting++; setTimeout(() => { resting--; queue.push(j); if (hands) next(); else queue.splice(0).forEach(plainly); }, 250 * j.tries ** 2); return; }
  console.warn("Picture not packed", why); plainly(j);
}
function plainly(j) {
  const all = [...users(j)]; lost.plain++;
  for (const t of all) t.dispose();
  j.source.data = j.image; j.source.packed = null;
  for (const t of all) {
    // It may have been a packed one before.
    if (t.isCompressedTexture) { t.isCompressedTexture = false; t.mipmaps = []; t.format = T.RGBAFormat; t.generateMipmaps = true; t.flipY = j.flip ?? true; }
    t.onUpdate = null; t.needsUpdate = true;
  }
}
// Once it is on the chip nobody needs the packed picture here. Should it be asked for
// again after all, there is plain grey for a moment, and it is fetched and packed anew.
const GREY = [0xfc, 0xfd, 255, 255, 255, 255, 255, 255, 0, 64, 0, 64, 0, 56, 255, 255];
function letGo(j, mips) {
  let timer = 0, again = false;
  const url = j.image.src;
  const plain = (n) => { const d = new Uint8Array(n); for (let i = 0; i < n; i += 16) d.set(GREY, i); return d; };
  Object.defineProperty(mips, "used", { value: () => { clearTimeout(timer); timer = setTimeout(() => {
    for (const m of mips) { const n = m.data.length; Object.defineProperty(m, "data", { configurable: true, get() {
      if (!again && hands) { again = true; const image = new Image(); image.onload = () => { queue.unshift({ ...j, image, tries: 0 }); next(); }; image.onerror = () => { setTimeout(() => { image.src = url; }, 3000); }; image.src = url; }
      return plain(n);
    } }); }
  }, 12000); } });
}
// The skin, the shirt and the trousers of somebody lie side by side in one picture,
// without a gap. In its smallest sizes they run into each other, and there was skin
// along every seam: a figure does without those.
export const seamless = (mips) => { const most = Math.max(mips[0].width, mips[0].height); return mips.filter((m, i) => !i || Math.max(m.width, m.height) >= Math.min(256, most / 2)); };
function packedAs(j, mips) {
  if (j.body) mips = seamless(mips);
  const all = [...users(j)];
  for (const t of all) t.dispose();
  // What stood in for it takes no room any more.
  const { stand: small } = j.source; if (small?.getContext) small.width = small.height = 1;
  j.source.data = { width: j.w, height: j.h }; j.source.stand = null; if (!j.once) j.source.packed = mips;
  if (!j.once) letGo(j, mips);
  for (const t of all) {
    t.isCompressedTexture = true; t.mipmaps = mips; t.format = T.RGBA_ASTC_4x4_Format; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true;
    // On a figure or a cart nobody else needs them once they are on the chip.
    t.onUpdate = j.once ? all.length === 1 ? () => { t.onUpdate = null; t.mipmaps = mips.map(({ width, height }) => ({ width, height, data: null })); } : null : mips.used;
  }
}
// Until it is packed a small copy stands in.
function stand(image, w, h) {
  const k = Math.min(1, 256 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext("2d", { willReadFrequently: true }); if (!x) return image; x.drawImage(image, 0, 0, c.width, c.height);
  // Empty: then rather the large one.
  const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && (d[i] || d[i + 1] || d[i + 2])) return c;
  lost.empty++; return image;
}
if (phone) {
  const load = T.TextureLoader.prototype.load;
  T.TextureLoader.prototype.load = function (url, done, ...rest) {
    const t = load.call(this, url, (x) => {
      const { source } = x, image = source.data;
      done?.(x);
      if (source.planned && image instanceof HTMLImageElement) {
        // The same picture has come a second time (`shared`): it is packed already, or will be.
        const p = source.packed; if (p) source.data = { width: p[0].width, height: p[0].height }; else if (source.stand) source.data = source.stand;
        if (p) Object.assign(x, { isCompressedTexture: true, mipmaps: p, format: T.RGBA_ASTC_4x4_Format, generateMipmaps: false, flipY: false });
        return;
      }
      if (!hands || /^(blob|data):/.test(url) || !(image instanceof HTMLImageElement) || image.naturalWidth * image.naturalHeight < 200000 || source.planned) return;
      source.planned = true;
      // Who asked for it says after this what kind of picture it is.
      queueMicrotask(() => {
        if (!hands || x.format !== T.RGBAFormat || !(x.colorSpace === T.SRGBColorSpace || /arm\.jpg$/.test(url)) || x.source !== source) return;
        const w = image.naturalWidth, h = image.naturalHeight;
        source.data = source.stand = stand(image, w, h); for (const u of source.users ?? [x]) u.needsUpdate = true;
        queue.push({ t: x, source, image, w, h }); next();
      });
    }, ...rest);
    return t;
  };
}

// The shapes of the land, the roads and the houses are never bent: their slopes and
// colours fit in a quarter of the room, and only where they lie is asked again (physics).
const FIXED = /^(ground|road|horizon|Chairman’s house|Lookout|Tea garden|New neighbourhoods|Gohal|Verge par|Malpatra|Wayside|stand\/)/;
export function lighten(scene) {
  if (!phone) return;
  const made = new Map(), gone = function () { this.array = new this.array.constructor(0); };
  // The ground leaves the chip when he is far off and comes back with him (world.js):
  // it must keep what it is drawn from. Emptied, it came back as nothing at all.
  const less = (name, a, keep) => {
    if (made.has(a)) return made.get(a);
    let b = a;
    if (a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === T.StaticDrawUsage && a.array instanceof Float32Array && a.itemSize === 3) {
      const s = a.array, n = a.count;
      if (name === "normal") { const d = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, s[i * 3 + k])) * 127); b = new T.BufferAttribute(d, 4, true); }
      else if (name === "color") { let most = 0; for (const v of s) if (v > most) most = v; if (most <= 1.0001) { const d = new Uint16Array(n * 3); for (let i = 0; i < d.length; i++) d[i] = Math.round(Math.max(0, Math.min(1, s[i])) * 65535); b = new T.BufferAttribute(d, 3, true); } }
    }
    if (!keep && b.isBufferAttribute && b.usage === T.StaticDrawUsage) b.onUpload(gone);
    made.set(a, b); return b;
  };
  for (const top of scene.children) if (FIXED.test(top.name)) top.traverse((o) => {
    const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || !g || Object.keys(g.morphAttributes).length) return;
    g.boundingSphere ?? g.computeBoundingSphere();
    for (const n of ["normal", "color", "uv"]) if (g.attributes[n]) g.attributes[n] = less(n, g.attributes[n], o.name === "ground" || o.name === "horizon");
  });
}

// Grey scans: `T.RedFormat` where only the first channel is read (hollows,
// heights), `T.RGFormat` where the second is (roughness is read from green).
export const grey = (t, format) => { t.format = format; return t; };

// The same picture asked for in two places goes to the chip once.
const sources = {};
export const shared = (t, name) => { t.source = sources[name] ??= t.source; if (phone) (t.source.users ??= new Set()).add(t); return t; };

// Numbers made here and never read again: gone after the one upload.
export function handOver(t) {
  t.onUpdate = () => {
    t.onUpdate = null;
    const { image } = t;
    if (image?.data) t.source.data = { data: null, width: image.width, height: image.height };
    for (const m of t.mipmaps || []) m.data = null;
  };
  return t;
}

// The pictures inside a model were unpacked as soon as it had come, four
// megabytes for each of 1024 points square, and most belong to people and things
// he has not met yet. As image elements they stay packed until they are drawn.
// After that nobody needs them, unless several textures share one.
const copy = T.Texture.prototype.copy;
T.Texture.prototype.copy = function (from) {
  from.source.userData = { shared: true };
  if (phone) (from.source.users ??= new Set([from])).add(this);
  copy.call(this, from);
  if (from.isCompressedTexture) this.isCompressedTexture = true;
  return this;
};
// On a phone what lies on people, carts and cars is made smaller at the moment it
// is first drawn: colours 1024 points at most, bumps and gloss 512.
function fit(t, most) {
  const { source } = t; let data = source.data, asked = false;
  if (!phone || !(data instanceof HTMLImageElement) || source.fitted) return;
  source.fitted = true; most /= t.colorSpace === T.SRGBColorSpace ? [1, 1.25, 1.5][tight] : [1, 1.5, 2][tight];
  // Colours are packed, from the moment somebody first looks.
  if (hands && t.colorSpace === T.SRGBColorSpace && data.naturalWidth * data.naturalHeight >= 200000) {
    const image = data, k = Math.min(1, most / Math.max(image.naturalWidth, image.naturalHeight)), w = Math.round(image.naturalWidth * k), h = Math.round(image.naturalHeight * k);
    t.onUpdate = null; let small = null;
    Object.defineProperty(source, "data", { configurable: true, enumerable: true, get() {
      if (!small) { small = stand(image, w, h); queue.unshift({ t, source, image, w, h, body: true, once: !source.userData?.shared }); queueMicrotask(next); }
      return small;
    }, set(v) { Object.defineProperty(source, "data", { configurable: true, enumerable: true, writable: true, value: v }); } });
    return;
  }
  Object.defineProperty(source, "data", { configurable: true, get() {
    if (!asked && data?.naturalWidth) {
      asked = true; const k = most / Math.max(data.naturalWidth, data.naturalHeight);
      if (k < 1) {
        const c = document.createElement("canvas"); c.width = Math.round(data.naturalWidth * k); c.height = Math.round(data.naturalHeight * k);
        const x = c.getContext("2d"); if (x) { x.drawImage(data, 0, 0, c.width, c.height); const p = x.getImageData(c.width >> 1, c.height >> 1, 1, 1).data, q = x.getImageData(c.width >> 2, c.height >> 2, 1, 1).data; if (p[3] || q[3]) data = c; else lost.empty++; }
      }
    }
    return data;
  }, set(v) { if (data instanceof HTMLCanvasElement && !v?.data) data.width = data.height = 1; data = v; } });
}
function once(t) {
  if (!(t.image instanceof HTMLImageElement) || t.onUpdate) return;
  t.onUpdate = () => {
    t.onUpdate = null;
    const { source } = t, { width, height } = source.data;
    // The renderer still asks for its size: that stays.
    if (!source.userData?.shared) source.data = { width, height, data: null };
  };
}
const packed = (parser) => {
  const { manager, crossOrigin, requestHeader } = parser.options;
  parser.textureLoader = new T.TextureLoader(manager).setCrossOrigin(crossOrigin).setRequestHeader(requestHeader);
  return { name: "packed_pictures" };
};
// The file a model came in, and the parts it was unpacked to, stay with its
// reader for as long as anybody holds the model. All is built by then.
const parse = GLTFLoader.prototype.parse;
GLTFLoader.prototype.parse = function (data, path, done, failed) {
  this.register(packed);
  return parse.call(this, data, path, (gltf) => {
    const { parser } = gltf, file = parser?.extensions?.KHR_binary_glTF;
    if (file) file.body = null;
    for (const s of gltf.scenes) s.traverse((o) => {
      for (const m of [o.material].flat()) if (m) for (const [k, v] of Object.entries(m)) if (v?.isTexture) { once(v); fit(v, /^(map|emissiveMap)$/.test(k) ? 1024 : 512); }
    });
    parser?.cache?.removeAll();
    done(gltf);
  }, failed);
};
