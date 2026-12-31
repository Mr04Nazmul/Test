// What a phone need not hold twice. An iPhone closes a page that takes too much
// memory and opens it anew, so once a picture is on the graphics chip the copy
// it was made from is let go, and grey pictures take no room for colours.
// Nothing here changes a single point of what is drawn.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import small from "./phone.json" with { type: "json" };

// A phone gets the largest pictures at half their size (scan/phone.py): on its
// screen nobody can tell, and it is a quarter of the memory.
export const phone = typeof matchMedia !== "undefined" && matchMedia("(pointer:coarse)").matches;
if (phone) {
  const has = new Set(small.map((n) => "./" + n));
  T.DefaultLoadingManager.setURLModifier((u) => (has.has(u) ? "./phone/" + u.slice(2) : u));
}

// Grey scans: `T.RedFormat` where only the first channel is read (hollows,
// heights), `T.RGFormat` where the second is (roughness is read from green).
export const grey = (t, format) => { t.format = format; return t; };

// The same picture asked for in two places goes to the chip once.
const sources = {};
export const shared = (t, name) => { t.source = sources[name] ??= t.source; return t; };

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
  return copy.call(this, from);
};
// On a phone what lies on people, carts and cars is made smaller at the moment it
// is first drawn: colours 1024 points at most, bumps and gloss 512.
function fit(t, most) {
  const { source } = t; let data = source.data, asked = false;
  if (!phone || !(data instanceof HTMLImageElement) || source.fitted) return;
  source.fitted = true;
  Object.defineProperty(source, "data", { configurable: true, get() {
    if (!asked && data?.naturalWidth) {
      asked = true; const k = most / Math.max(data.naturalWidth, data.naturalHeight);
      if (k < 1) {
        const c = document.createElement("canvas"); c.width = Math.round(data.naturalWidth * k); c.height = Math.round(data.naturalHeight * k);
        c.getContext("2d").drawImage(data, 0, 0, c.width, c.height); data = c;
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
