DROP-IN 3D MODELS (.glb)
========================
The portfolio works out of the box with sculpted Three.js meshes.
To upgrade any hero asset to a rigged Blender/Sketchfab model, drop a .glb file here with these exact filenames:

  horse.glb     -> Replaces each of the 5 white horses pulling the royal chariot (auto-plays gallop animation if present)
  chariot.glb   -> Replaces the royal chariot carriage
  lion.glb      -> Replaces the Great Golden Lion perched on the moonlit forest crag (auto-plays idle/roar animations)
  deer.glb      -> Replaces the roaming woodland deer herd

Tip: Keep models under 5 MB each (use gltf.report or Blender Draco compression) for fast loading on Vercel.

REFERENCE WOODLAND ASSETS
=========================
These bundled assets are used by the Enchanted Forest; compressed tree models use the local Draco decoder in /draco/:

  folio-oak-tree.glb
  folio-birch-tree.glb
  folio-lanterns.glb

See THIRD_PARTY_NOTICES.md for attribution and license details.
