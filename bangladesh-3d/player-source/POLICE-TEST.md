# Development branch testing

Serve bangladesh-3d over HTTP. Use ?play&motion&drive&transport=roadster&villageSave for interactive play. H punches, Shift+H pushes, hold G to guard. The touch bar provides ঘুষি, ব্লক and conditional আত্মসমর্পণ. Ordinary phone calls keep their original 600000 ms wall-clock delay. Assault creates a separate incident. Sentence lengths in player/custody.js are seconds. Test saves use the existing localStorage profile. This is a local single-player system.

Run BASE=http://127.0.0.1:8790/ python test_response.py with Playwright and system Chromium. The tests drive the real game in capture/logic mode, stepping simulation time explicitly. test_enforcement.py also requests framebuffer captures. test_cell.py seeds a jail save to exercise confinement and expiry. Simulated time is not a rendering benchmark.

## Assets
- police-source/SUV.blend and SUV.glb are Blender 4.3.2 conversions of Comrade1280's SUV from the supplied Google Drive archive 12AzC7-8v4bzlZ3J6mmNKa4vfhlPPZgbR, CC BY 4.0, see SUV-LICENSE.txt. Reconnected body and wheel textures, simplified optics and glass. Study asset only.
- Runtime patrol.glb, patrol.blend, patrol.py and precinct.js recovered from the existing Rupnagar project. Station and vehicle fittings use Three.js. No separate external vehicle licence inferred for project files.
- Police GLB already supplied with the project. The separate Drive archive 1PMedlmMw98nqZ8UZn92Ri12fq8cBb-Gt includes a Meshy base and officer variants. See POLICE.md for existing integration.
- Existing motion tuning and impact profiles retained with extra neck and spine proxy sizes. No proprietary game runtime or archive contents bundled.

## Limits
This is a development build. The 18-link fall solver adds relative angular feedback and elbow/knee motors, not full standing active balance. Crime categories are configurable in police.js; some only have API entry points. Vehicle uses road samples and Rapier contact forces; reverse travel, junctions, blocked routes, boarding, officer seat animations and navigation in confined spaces need further work. Station is not a Blender building. Driver and backup coordination, pedestrian schedules, fully animated restraint, and device benchmarks remain incomplete.

## Precinct regression checks
- `node test_precinct_unit.mjs`: checks paved footprint boundaries, migration of old pursuit saves, and independent pursuit and phone-call clocks.
- `test_precinct_regression.py`: checks the built game after a wall-clock jump, renders the cell to inspect meadow instances, restores a jail save, and verifies release.
- `test_response.py`: asserts all custody stages on the market route, including boarding, ride, intake, confinement, and release. Run the Python tests against the built site with `BASE`; set `CHROMIUM` to override the browser executable.
- The gates and changes in floor height are traversed with the existing character collider. The new SUV remains an authoring asset; the tested custody route uses the existing patrol vehicle. These tests use stepped Chromium simulation, not physical-phone tests or frame-rate measurements.
