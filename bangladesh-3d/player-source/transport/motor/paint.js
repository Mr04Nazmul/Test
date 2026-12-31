// No two alike: each parked machine keeps its own colour, chosen by its place.
import { Color } from "three";
const coats = {
  cng: ["#0b7a3e", "#0b7a3e", "#0b7a3e", "#0d6b46", "#a9afb0"], // green for hire, silver private
  commuter: ["#a01418", "#15171a", "#1a3f8c", "#5a1016"],
  naked: ["#1d57b8", "#17191c", "#b3121a", "#4b5157"],
  sport: ["#c0151b", "#16181b", "#1a4fc0"],
};
export function dress(model, id) {
  let own;
  model.traverse((o) => {
    if (o.isMesh && o.material.name === "Paint") o.material = own ??= o.material.clone();
  });
  if (!own || !coats[id]) return null; // painted as they came
  const first = own.color.clone();
  return (slot) => own.color.copy(coatOf(id, slot) || first);
}
// Its colour, or null for the one it came with.
const shade = new Color();
export function coatOf(id, { p, place }) {
  const list = coats[id];
  if (!list) return null;
  const n = Math.abs(Math.round(p.x * 7.3) * 31 + Math.round(p.z * 5.1) * 17);
  // What carries people for hire is green and stays green, whoever sits in it.
  if (place === "taken" && id === "cng") return shade.set(list[0]);
  if (place === "bazaar" && n % 2) return null;
  return shade.set(list[n % list.length]);
}
