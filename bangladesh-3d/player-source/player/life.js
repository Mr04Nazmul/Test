import { inspectPack } from "./pantry";
import * as T from "three";
import { shops, product } from "./goods";
import { waterLife } from "./wild";
import layout from "../layout.json";
import { time } from "../world";
import { weather } from "../sky";
const all = shops.flatMap((b) => b.goods),
  get = (id) => all.find((p) => p.id === id);
export function life(scene, cam, canvas, s, c, man, bank) {
  const data = (s.market ??= {
    stock: {},
    owned: {},
    rep: 80,
    reports: [],
    held: null,
    fine: 0,
  });
  const stalls = layout.buildings
    .filter((b) => b.id.startsWith("shop"))
    .map((b, i) => {
      const g = new T.Group();
      g.position.set(b.x, 2, b.z);
      g.rotation.y = (b.rotation * Math.PI) / 180;
      scene.add(g);
      const items = [];
      for (const [j, p] of shops[i].goods.entries()) {
        const count = capacity(p.id),
          model = product(p);
        const units = model.children.map((mesh) => {
          const inst = new T.InstancedMesh(mesh.geometry, mesh.material, count);
          inst.userData.id = p.id;
          inst.castShadow = false;
          inst.receiveShadow = true;
          inst.frustumCulled = false;
          g.add(inst);
          items.push(inst);
          return inst;
        });
        for (let k = 0; k < count; k++) {
          let x,
            y,
            z,
            angle = 0,
            scale = 1;
          const size = shops[i].goods.length;
          if (i === 0) {
            if (k === 0 && j < 10) {
              x = -1.81 + j * 0.221;
              y = 1.073;
              z = 1.76;
              scale = 0.78;
            } else {
              const n = j * 14 + k - 1 + (j >= 10 ? 1 : 0);
              if (n < 72) {
                x = -1.55 + (n % 12) * 0.28;
                y = 0.413 + Math.floor(n / 12) * 0.36;
                z = -1.91;
                scale = 0.89;
              } else {
                let q = n - 72,
                  side = q < 72 ? -1 : 1;
                x = side * 2.203;
                y = 0.427 + Math.floor((q % 72) / 12) * 0.354;
                z = -1.82 + (q % 12) * 0.297;
                angle = (-side * Math.PI) / 2;
                scale = 0.91;
              }
            }
          } else if (k < 3) {
            x = -0.91 + ((j + 0.5) / size - 0.5) * 3.67;
            z = 2.67 - k * 0.29;
            y = 1.1125;
            if (p.type === "w") scale = 0.68;
          } else {
            let n = (k - 3) * size + j;
            x = -2.54 + (n % 12) * 0.457;
            y = 0.591 + Math.floor(n / 12) * 0.54;
            z = -2.897;
            scale = p.type === "u" ? 0.78 : p.type === "r" ? 1.43 : 1.04;
          }
          if (!i && k > 0) {
            scale *= 0.94 + 0.095 * Math.sin(j * 7 + k * 3);
            angle += 0.118 * Math.sin(k * 19 + j);
          }
          model.position.set(x, y + (p.type === "f" ? 0.044 : 0), z);
          model.scale.setScalar(scale);
          model.rotation.set(p.type === "f" ? -1.52 : 0, angle, 0);
          model.updateMatrixWorld(true);
          units.forEach((u, l) =>
            u.setMatrixAt(k, model.children[l].matrixWorld),
          );
        }
      }
      return { ...shops[i], g, items, i };
    });
  function capacity(id) {
    return id < 10
      ? 15
      : id >= 170
        ? 14
        : 3 + Math.floor(48 / shops[Math.floor(id / 10)].goods.length);
  }
  const dist = (b) =>
    Math.hypot(b.g.position.x - s.p.x, b.g.position.z - s.p.z);
  const night = () =>
    weather === "Night" ||
    (weather === "Cycle" && time.value % 1200 > 525 && time.value % 1200 < 914);
  const open = (b) => !night() || b.i === 8;
  const near = () =>
    stalls.find((b) => {
      if (
        dist(b) > 5 ||
        Math.abs(s.p.y - 2.2) > 0.55 ||
        s.riding ||
        s.boating ||
        s.swim
      )
        return false;
      const x = Math.abs(s.p.x - b.g.position.x),
        z = (s.p.z - b.g.position.z) * (b.g.rotation.y ? -1 : 1);
      return b.i
        ? x < 3.04 && z > -3.16 && z < 3.15
        : x < 2.56 && z > -2.1 && z < 1.84;
    });
  function stock(id) {
    let rec = (data.stock[id] ??= { n: capacity(id), at: Date.now() });
    const steps = Math.floor((Date.now() - rec.at) / 180000);
    if (steps > 0) {
      rec.n = Math.min(capacity(id), rec.n + steps);
      rec.at += steps * 180000;
    }
    return rec;
  }
  let discount = null,
    detail = null,
    held = null,
    active = null;
  const price = (p) =>
    Math.ceil(
      p.price *
        (1 + Math.min(6, capacity(p.id) - stock(p.id).n) * 0.045) *
        (discount === p.id ? 0.9 : 1),
    );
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
        "কেনাকাটার ব্যাগ",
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
    const bag = btn("pack", "আমার কেনাকাটা");
    if (!b || !open(b))
      return show(
        "গ্রামের বাজার · ৳" + s.money,
        bag +
          "<p>" +
          (b
            ? "এখন বন্ধ। রাতে ফার্মেসি খোলা।"
            : "দোকানের ভেতরে ঢুকে পণ্যে ট্যাপ করুন।") +
          "</p>" +
          stalls
            .slice()
            .sort((x, y) => dist(x) - dist(y))
            .map((a) => a.name + " · " + Math.round(dist(a)) + " মি")
            .join("<br>"),
      );
    if (op === "list") {
      detail = null;
      discount = null;
    }
    if (p && b.goods.includes(p)) {
      detail = p.id;
      if (op === "ask")
        message = "ভাই, " + p.label + " নেবেন? দাম " + price(p) + " টাকা।";
      if (op === "deal") {
        discount = data.rep >= 50 ? p.id : null;
        message =
          discount != null
            ? "আচ্ছা, দশ শতাংশ কম রাখলাম।"
            : "বাকিতে বা কমে দেব না।";
      }
      if (op === "argue") {
        data.rep = Math.max(0, data.rep - 3);
        discount = null;
        message = "শান্ত হোন ভাই, ঝগড়া করে কী লাভ?";
      }
      if (["buy", "take", "force"].includes(op)) {
        const rec = stock(p.id),
          cost = price(p);
        if (!rec.n) message = "শেষ হয়ে গেছে।";
        else if (s.action || s.carry || s.speed > 0.4)
          message = "আগে স্থির হয়ে দাঁড়ান।";
        else if (op === "buy" && s.money < cost) message = "টাকা কম আছে।";
        else {
          if (op === "buy") {
            s.money -= cost;
            message = "ধন্যবাদ। আবার আসবেন।";
          } else {
            let witnesses = [];
            data.rep = Math.max(0, data.rep - (op === "force" ? 30 : 15));
            data.reports.push({
              shop: b.i,
              id: p.id,
              witnesses,
              at: Date.now(),
            });
            data.fine += cost * (op === "force" ? 3 : 2);
            message =
              "এই! টাকা না দিয়ে নিচ্ছেন কেন? থানায় অভিযোগ করেছি। সাক্ষী " +
              witnesses.join(", ");
          }
          rec.n--;
          own[p.id] = (own[p.id] || 0) + 1;
          data.held = p.id;
          discount = null;
        }
      }
      c.save();
    }
    if (op === "fine") {
      const n = Math.min(data.fine, s.money);
      data.fine -= n;
      s.money -= n;
      c.save();
    }
    if (detail !== null && !b.goods.some((g) => g.id === detail)) detail = null;
    const a = b.goods.find((t) => t.id === detail);
    let html =
      bag +
      btn("list", "পণ্যসমূহ") +
      "<p>সুনাম " +
      data.rep +
      " · অভিযোগ " +
      data.reports.length +
      (data.fine ? btn("fine", "জরিমানা ৳" + data.fine) : "") +
      "</p>";
    if (message) html += '<p style="color:#ffe2a1">' + message + "</p>";
    if (a && [0, 1, 2, 4, 5, 170, 171, 172, 173, 174].includes(a.id))
      html += '<div id="packView"></div>';
    if (a)
      html +=
        "<b>" +
        a.label +
        " · ৳" +
        price(a) +
        " · মজুত " +
        stock(a.id).n +
        "</b><br>" +
        [
          ["deal", "কম রাখেন"],
          ["buy", "কিনুন"],
          ["argue", "তর্ক করুন"],
          ["take", "না দিয়ে নিন"],
          ["force", "জোর করে নিন"],
        ]
          .map(([k, t]) => btn(k + "-" + a.id, t))
          .join("");
    else
      html += b.goods
        .map((a) =>
          btn(
            "ask-" + a.id,
            a.label + " · ৳" + price(a) + " × " + stock(a.id).n,
          ),
        )
        .join("");
    show(b.name + " · ৳" + s.money, html);
    if (a) inspectPack(a.id, document.querySelector("#packView"));
  }
  let press;
  canvas.addEventListener(
    "pointerdown",
    (e) => (press = [e.clientX, e.clientY]),
  );
  canvas.addEventListener("pointerup", (e) => {
    const b = near();
    if (
      !b ||
      !press ||
      Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 7
    )
      return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: ((e.clientX - r.x) / r.width) * 2 - 1,
        y: 1 - ((e.clientY - r.y) / r.height) * 2,
      },
      cam,
    );
    let hit = ray.intersectObjects(b.items.filter((a) => a.visible))[0]?.object;
    while (hit && hit.parent !== b.g) hit = hit.parent;
    if (hit) c.openShop?.("ask-" + hit.userData.id);
  });
  const wild = waterLife(scene, s, bank, night);
  function update(dt) {
    wild(dt);

    for (let a of stalls) {
      a.g.visible = dist(a) < 18;
      if (a.g.visible)
        for (let item of a.items) {
          const full = capacity(item.userData.id),
            remaining = stock(item.userData.id).n;
          item.count = dist(a) < 7 ? remaining : Math.min(4, remaining);
        }
    }
    if ((held?.userData.id ?? null) !== data.held) {
      held?.removeFromParent();
      held = null;
      if (get(data.held)) {
        held = product(get(data.held));
        held.userData.id = data.held;
        man.bones.HandR.add(held);
        held.position.set(0, 0.075, 0);
      }
    }
    if (held) held.visible = !s.carry && !s.action && !s.riding && !s.boating;
  }
  return { update, menu, near, stalls };
}
