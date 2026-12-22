// Metres, seconds and kilograms for a 1.70 m villager.
export const profile = {
  "height": 1.7,
  // Half the elbow width standing, and with the arms pumping at a run.
  capsuleRadius: .26,
  runRadius: .36,
  radiusRate: .35,
  probeRadius: .1,
  headRadius: .12,
  mass: 68,
  // Load on cycles, vans and boats. Their acceleration is tuned for this,
  // rider and belongings together.
  vehicleLoad: 97,
  "skinWidth": 0.02,
  "acceleration": 10,
  "airControl": 0.35,
  "coyoteTime": 0.12,
  "deceleration": 12,
  "fallRagdollDropHeight": 2.2,
  "fallRagdollImpactSpeed": 7.5,
  footSnapDistance: .28,
  "jumpVelocity": 3.35,
  "maxFallSpeed": 20,
  "runCycle": {
    "strideLength": 0.955,
    "cycleDuration": 0.733
  },
  "runSpeed": 2.606,
  "slopeLimitDeg": 50,
  "stepHeight": 0.35,
  "stepMinWidth": 0.3,
  "turnSpeed": 10,
  "walkCycle": {
    "strideLength": 0.602,
    "cycleDuration": 0.933
  },
  "walkSpeed": 1.291,
  "gravity": 9.81,
  "dt": 0.016666666666666666,
  "ik": {
    "maxCorrection": 0.3,
    "pelvisMaxDrop": 0.22,
    "rayLength": 0.55,
    "blendTime": 0.12,
    "footSnap": 0.25
  }
}
