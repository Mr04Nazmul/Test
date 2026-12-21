import {
  AnimationClip,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from "three";
import gait from "./cmu-gait.json" with { type: "json" };

// The recording drives Blue's main joints. Use the relaxed hand pose for
// fingers, which were not individually tracked in the source takes.
export function capturedGait(clips) {
  const idle = clips.find((c) => c.name === "Idle");
  for (const [name, { n, tracks }] of Object.entries(gait)) {
    const times = Array.from({ length: n + 1 }, (_, i) => i / 30);
    const curves = Object.entries(tracks).map(([key, values]) =>
      key === "position"
        ? new VectorKeyframeTrack("mixamorigHips.position", times, values)
        : new QuaternionKeyframeTrack(
            "mixamorig" + key + ".quaternion",
            times,
            values,
          ),
    );
    curves.push(
      ...idle.tracks.filter((t) => /Hand.*\.quaternion$/.test(t.name)),
    );
    clips[clips.findIndex((c) => c.name === name)] = new AnimationClip(
      name,
      n / 30,
      curves,
    );
  }
}
