# Shop survey — baseline 4e80ef1

Regenerate audit.json with python interiors/audit.py from player-source. Snapshot includes layout buildings, parcel sites, position, local yaw in radians, products per instance, GLB mesh, skin and animation inventories. Product records describe the pre-existing self-service inventory. New workshop props remain separate to avoid changing saved stock IDs.

There are 36 layout homes and 164 parcel homes, 17 main shops and 34 satellite shops. See civic.js (main stalls), market.js (grocer), districts.js (branches), player/goods.js and pantry.js (stock), player/life.js (stock, bag, hand and selection), player/physics.js (streaming static scenery), controller.js (save), villagers.js (eleven residents and police), capture.js and pose.js (player animation). The current hand attachment snaps after selection. It does not reserve a physical unit. Existing use includes consumables, tools, transport, fishing, furniture, carry crate and doors. No dedicated meat shop is mapped.

## Walkthrough findings by type
- Grocery has a custom counter and shelves, pantry packs, no balance or physical change. Central room narrower than branches.
- Tea, restaurant and sweets share tables. No separate brewing or plating equipment.
- Produce uses a generic round shape, including upright eggplant and cucumber. Fruit lacks display baskets. Fish lies flat without a wet tray. Rice has no weighing area.
- Clothing and tailoring lack hanging garments and sewing equipment. Pharmacy has only three catalog goods.
- Main salon has a stool. Branches have a metal panel without reflection. Neither has articulated shears.
- Cycle shop lacks a tool station. Recharge, hardware, stationery and agricultural stock share shelving without dedicated fixtures. Street food lacks a preparation counter.
- The 34 branches use a repeated 14-entry type cycle. Branch shelf rows hold 15 units each. Inspect branch shelf offsets separately from the central fixtures. Narrow tools and thin display parts are skipped by the legacy collider importer.

## Scope and rollback
New Blender meshes and procedural finish designs authored here for this project. No new third-party models. Existing market texture credits remain in ASSETS.md. Files in metres. Rebuild with blender -b -t 2 -P interiors/build.py. Restore safely in a separate checkout with git worktree add ../shop-baseline 4e80ef1. Use a different localhost port for a separate browser save.

After rebuilding, pack with gltfpack 1.3.0 (MIT, https://github.com/zeux/meshoptimizer) using -i interiors/Workshop.glb -o /tmp/packed.glb -kv -kn -km -cc -noq and copy packed.glb over Workshop.glb. Keep named parents for the fittings and scissors. sources.json lists visual references only. No downloaded reference photograph, logo or watermark is redistributed. The cabinet finish uses the game's existing plank maps. Other kit materials are primarily PBR factors, without bespoke wear maps.
