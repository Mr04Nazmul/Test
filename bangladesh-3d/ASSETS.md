# Asset and license manifest

## Poly Haven

The assets below are distributed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). See [Poly Haven's asset license](https://polyhaven.com/license). Each texture set in public uses the original 1K JPEG diffuse, OpenGL normal, roughness and ambient occlusion maps. The filename suffixes are _diff, _nor_gl, _rough and _ao.

| Local stem or file | Source | Application |
| --- | --- | --- |
| bark_brown_01 | https://polyhaven.com/a/bark_brown_01 | Tree bark and poles |
| dirt_floor | https://polyhaven.com/a/dirt_floor | Soil, paths and foundations |
| leafy_grass | https://polyhaven.com/a/leafy_grass | Ground |
| plastered_wall_02 | https://polyhaven.com/a/plastered_wall_02 | Walls |
| rusty_corrugated_iron | https://polyhaven.com/a/rusty_corrugated_iron | Ribbed roofs |
| thatch_roof_angled | https://polyhaven.com/a/thatch_roof_angled | Straw, baskets and boat covers |
| wood_planks_dirt | https://polyhaven.com/a/wood_planks_dirt | Timber, shutters, jetties and boats |
| dawn.hdr | https://polyhaven.com/a/kiara_1_dawn | 1K environment lighting only |

## Project art

All meshes are constructed at runtime by the included source. The crown.png and palm.png cutouts were drawn procedurally by foliage.py. The sky is generated in GLSL. The reference was used for visual review and is not bundled or sampled by the renderer. No third-party model files or AI-generated screenshots are used.

## Runtime dependencies

Three.js (MIT) includes Reflector and RGBELoader. Lucide provides interface icons under ISC and MIT. The original notices are reproduced in LICENSES. Build and testing dependencies are pinned in package-lock.json.
