# Puffle Rush model recovery inventory

These are the exact binary GLB model files copied from Candy Rush's tracked assets. Their Git blob SHA-1 values match the source repository's file blob SHA-1 values, confirming byte-for-byte identity.

Source repository: https://github.com/solo23cute/Candy-Rush-mobile-game-

Original source directory: app/src/main/assets/models/

## Imported models

- `puffle.glb` — source Git blob `012dfa33713a3b30cd8a721fcd5727a899fbea46`
- `puffle_new.glb` — source Git blob `e25125d7a5bb27460cfddc4548c6f52c23323fca`
- `puffle2.glb` — source Git blob `70f43220b50bc54a99f2b6780304dfd1759e73d3`
- `blue_puffle.glb` — source Git blob `9df6b75923d8ab40dc7b4e3e9ed00e38c23afb80`
- `blue_puffle_pr.glb` — source Git blob `2ef17e35d24abfde713f55033c8f6df49f46229c`
- `crystal_creature.glb` — source Git blob `41150118f2454e151e9b94b22b0ffad8e166d0aa`
- `crystal_creature2.glb` — source Git blob `d49f664c94c7635f57ff15ece30b76900c2e8526`
- `cute_penguin.glb` — source Git blob `c24b56f58b3feea53fc7657e48f884b63346cdf2`
- `donut_sphere.glb` — source Git blob `62b263807aec6988118d55398711020a5298a7fa`
- `donut_sphere2.glb` — source Git blob `acfd5b9e6bef37fd35d62b8dd0ad60bc1353114c`
- `fluffy_creature.glb` — source Git blob `8ffa4dd40ce5cb3949aa6b366efab40fc30c61a7`
- `fluffy_creature2.glb` — source Git blob `1f0bb4e787c75c7be05d8ca94485adc953785a25`

## Additional original models still present in Candy Rush

The source repository also contains `fluffy_creature3.glb`, `galaxy_ram.glb`, `penguin.glb`, `penguin2.glb`, `pink_fluffy.glb`, `crystal_creature` variants, `pr_*` variants and additional duplicates / high-resolution exports. These remain in the source repository and can be transferred in later batches.

## Safety

No existing Puffle Rush renderer or gameplay files are replaced. These are staged as original assets only. Integration requires model loading checks for orientation, scale, materials, textures, performance, and confirmed species mapping.

The initial three small Puffle GLBs are retained at `public/assets/puffles/` from the first recovery commit.
