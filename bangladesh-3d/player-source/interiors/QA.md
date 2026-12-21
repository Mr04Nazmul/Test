# AMAR GRAM — shop build checks

Scope is phases 1 and 2. Shop lists and floor plans are sourced from the existing map. The audit covers placement data, the catalog, current code paths and binary model headers. It is not a manual walk through every building.

- Start a web server from bangladesh-3d on port 8792. Use test_interiors.py on the backup, then AFTER=after python test_interiors.py on the development build. Uses controlled game positions, touch emulation, low settings, shadows off and the Three.js framebuffer without UI.
- python test_stock.py checks the 51 shops in the actual player build using controlled coordinates. It records newly fitted object transforms, active collider counts and mirror and shear node presence. TOUCH=1 switches to mobile emulation. It does not exercise purchasing, fingers or a physical phone.
- python interiors/check.py verifies the packed GLB root names, normals, UV attributes and triangle counts. The mesh inventory counts reused meshes for each occurrence. Per-shop workstations are lazy-built. The shared mirror only renders close to a salon. Collision proxies cover large furniture and raised tile floors. Small displayed items lack individual colliders.
- The initial capture wait timed out because capture mode has no animation loop. The updated test advances life.update while waiting for the streamed kit. The initial Meshopt export removed unused UV attributes. The final -kv export keeps them.
- Open issues include variation between individual businesses, repeated cabinet designs and stock, complete product packaging, hanging supports and contact checks, custom surface wear, wall and furniture collision coverage, and reflection cost. No measured phone FPS. No haircut, new mission, redesign of Najmul or changes to save keys.
- Object grip, chair sit/stand alignment, scissor use, handover, physics for loose goods and per-item persistence belong to later phases and are not implemented by this asset pass. Existing stock selection remains separate from new display samples.

The final touch-emulated Chromium run checked all 51 shop instances, 604 fitted placements and 67 per-shop collider activations summed across the run. It reported zero page errors. These counts are from controlled-position checks and are independent of frame rate.
