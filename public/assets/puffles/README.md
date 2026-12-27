# Recovered Puffle model assets

Exact GLB binary assets copied from Candy Rush; these are original project files, not newly generated substitutes.

| File | Original Candy Rush path |
|---|---|
| candy-rush-puffle.glb | app/src/main/assets/models/puffle.glb |
| candy-rush-puffle-new.glb | app/src/main/assets/models/puffle_new.glb |
| candy-rush-puffle-variant-2.glb | app/src/main/assets/models/puffle2.glb |

## Attribution and provenance

Candy Rush credits the base Puffle model to crisradeolun on Sketchfab:
https://sketchfab.com/3d-models/puffle-e25f72ebb8db4ae88c42150eb2534a29

License stated by the Candy Rush source repository: CC-BY-4.0.

The GLBs are preserved as binary assets, including embedded geometry and texture data where present. They have not been converted to text or approximated procedurally.

Puffle Rush currently builds its own procedural Three.js Puffle in src/puffle.js. These files are staged separately so they can be checked in the existing renderer before changing playable character rendering.

## Required validation before runtime integration

- Load each GLB in Three.js and verify orientation, scale, materials and textures.
- Confirm species/variant mapping.
- Check mobile performance and memory use.
- Preserve the existing procedural renderer as a fallback.
