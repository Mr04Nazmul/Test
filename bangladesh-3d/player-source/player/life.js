import { errands } from "./errands.js";
import { stores } from "../structures.js";
import { micro } from "./micro";
import { orchard } from "./orchard";
import { swimming } from "./waterfowl";
import { herds } from "./herds";
import { inspectPack } from "./pantry";
import * as T from "three";
import { shops, product } from "./goods";
import { handling } from "./body/bearing.js";
import { waterLife } from "./wild";
import { weather, hour } from "../sky";
const all = shops.flatMap((b) => b.goods),
  get = (id) => all.find((p) => p.id === id);
export function life(scene, cam, canvas, s, c, man, bank, ph) {
  const data = (s.market ??= {
    stock: {},
    owned: {},
    rep: 80,
    reports: [],
    held: null,
    fine: 0,
  });
  const stalls = stores.map((store) => ({
    ...shops[store.type], name: store.title, store, i: store.type, serial: store.serial, branch: store.branch,
    g: { position: new T.Vector3(store.x, 2, store.z) },
  }));
  const capacity = (id) => (id < 10 ? 15 : id >= 170 ? 14 : 3 + Math.floor(48 / shops[Math.floor(id / 10)].goods.length));
  const dist = (b) =>
    Math.hypot(b.g.position.x - s.p.x, b.g.position.z - s.p.z);
  const night = () =>
    weather === "Night" ||
    (weather === "Cycle" && hour() > 0.437 && hour() < 0.762);

  // Inside the shop, or under its awning in front.
  const spot = new T.Vector3();
  const near = () =>
    s.riding || s.boating || s.swim ? undefined : stalls.find((b) => {
      if (dist(b) > 7) return false;
      spot.copy(s.p).applyMatrix4(b.store.inverse);
      return Math.abs(spot.x) < 3.1 && spot.z > -3.6 && spot.z < 3.1 && Math.abs(spot.y) < 0.8;
    });
  function stock(id, b) {
    const max = b.branch ? 1 + Math.floor(60 / b.goods.length) : capacity(id);
    const key = b.branch ? b.serial + "." + id : id;
    let rec = (data.stock[key] ??= { n: max, at: Date.now() });
    const steps = Math.floor((Date.now() - rec.at) / 180000);
    if (steps > 0) {
      if (rec.n < max) rec.n = Math.min(max, rec.n + steps);
      rec.at += steps * 180000;
    }
    return rec;
  }
  let detail = null,
    held = null;
  const btn = (id, t) => '<button data-k="life:' + id + '">' + t + "</button>";
  function menu(key, show) {
    const b = near();
    let message = "",
      p = get(+key.split("-")[1]);
    const [op] = key.split("-");
    const own = data.owned;
    if (op === "pack" || op === "hold" || op === "use" || op === "store") {
      if (op === "store") data.held = null;
      if (p && own[p.id] > 0 && !s.action && !s.carry) {
        if (op === "hold") data.held = p.id;
        if (op === "use" && p.use) {
          const u = p.use;
          if (u === "e") s.hunger = Math.max(0, s.hunger - 24);
          else if (u === "d") s.thirst = Math.max(0, s.thirst - 32);
          else if (u === "h") s.hygiene = Math.min(100, s.hygiene + 25);
          else if (u === "m") s.health = Math.min(100, s.health + 8);
          else {
            s.bag[u]++;
            s.slots[s.slot] = u;
          }
          if (!--own[p.id] && data.held === p.id) data.held = null;
          message = p.label + " ব্যবহার করেছেন।";
        }
      }
      c.save();
      return show(
        "আমার ব্যাগ",
        btn("list", "বাজার") +
          (data.held != null ? btn("store", "হাত খালি করুন") : "") +
          "<p>" +
          message +
          "</p>" +
          all
            .filter((a) => own[a.id])
            .map(
              (a) =>
                "<div>" +
                a.label +
                " × " +
                own[a.id] +
                btn(
                  "hold-" + a.id,
                  data.held === a.id ? "হাতে আছে" : "হাতে নিন",
                ) +
                (a.use
                  ? btn(
                      "use-" + a.id,
                      {
                        e: "খান",
                        d: "পান করুন",
                        m: "ব্যান্ডেজ লাগান",
                        h: "পরিষ্কার করুন",
                      }[a.use] || "সরঞ্জামে নিন",
                    )
                  : "") +
                "</div>",
            )
            .join(""),
      );
    }
    const bag = btn("pack", "আমার ব্যাগ");
    if (!b)
      return show(
        "গ্রামের বাজার",
        bag +
          "<p>দোকানের সামনে যান, দোকানদার জিনিস দেবেন।</p>" +
          stalls
            .slice()
            .sort((a, b) => dist(a) - dist(b))
            .map((a) => a.name + " · " + Math.round(dist(a)) + " মি")
            .join("<br>"),
      );
    if (op === "list") detail = null;
    if (p && b.goods.includes(p)) {
      detail = p.id;
      if (op === "take") {
        const rec = stock(p.id, b);
        if (!rec.n) message = "মজুত শেষ। কিছুক্ষণ পর আবার দেখুন।";
        else {
          const no = tasks.buy(b, p, () => { rec.n--; own[p.id] = (own[p.id] || 0) + 1; data.held = p.id; c.save(); }, () => {});
          if (!no) return show(null);
          message = no;
        }
      }
    }
    if (op === "do") {
      const no = tasks.serve(b, +key.split("-")[1]);
      if (!no) return show(null);
      message = no;
    }
    const a = b.goods.find((g) => g.id === detail);
    let html = bag + (a ? btn("list", "সব পণ্য") : "") + "<p>আপনার কাছে ৳" + (s.money === Infinity ? '∞' : tasks.bn(s.money)) + (s.due ? " · বাকি ৳" + tasks.bn(s.due) : "") + "</p>";
    if (message) html += '<p style="color:#ffe2a1">' + message + "</p>";
    if (a && [0, 1, 2, 4, 5, 170, 171, 172, 173, 174].includes(a.id))
      html += '<div id="packView"></div>';
    if (a)
      html += "<b>" + a.label + " · ৳" + tasks.bn(a.price) + " · মজুত " + tasks.bn(stock(a.id, b).n) + "</b> " + (stock(a.id, b).n ? btn("take-" + a.id, "কিনুন ৳" + tasks.bn(a.price)) : "শেষ");
    else {
      const here = tasks.services(b);
      if (here.length) html += here.map(([label], i) => btn("do-" + i, tasks.bn(label))).join("") + "<hr>";
      html += b.goods.map((a) => btn("ask-" + a.id, a.label + " ৳" + tasks.bn(a.price))).join("");
    }
    show(b.name, html);
    if (a) inspectPack(a.id, document.querySelector("#packView"));
  }
  const tasks = errands(scene, s, c, ph, man, stalls, near);
  const meadow = micro(scene, s, night),
    birds = orchard(scene, s, night);
  const ducks = swimming(scene, s, night);
  const herd = herds(scene, s, night);
  const wild = waterLife(scene, s, bank, night, c, man);
  function update(dt) {
    wild(dt);
    meadow(dt);
    birds(dt);
    ducks(dt);
    herd.tick(dt);

    tasks.update(dt);
    if ((held?.userData.id ?? null) !== data.held) {
      held?.removeFromParent();
      held = null;
      if (get(data.held)) {
        held = product(get(data.held));
        held.userData.id = data.held;
        man.bones.HandR.add(held);
        held.position.set(0, 0.075, 0);
        handling(held);
      }
      // On foot the walking figure takes it.
      if (man.rge) man.rge.goods = held;
    }
    if (held)
      held.visible =
        !s.carry && !s.action && !s.riding && !s.boating && !s.pushing && !s.swim &&
        !(man.rge && (s.using || s.meet));
  }
  return { update, menu, near, tasks, stalls, herd, ducks: ducks.groups, night };
}
