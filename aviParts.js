// Avi's model comes in parts (models/avi/): core.glb holds the rig, head, neck, eyelids and animations;
// each outfit is body_<id>.glb and each built-in hat is hat_<id>.glb. A page loads the core plus only the
// parts it shows, instead of one file with every outfit. tools/split_avi.py makes the parts from the
// Blender export; the mesh and texture data is the same, byte for byte.
// No three.js import, so any page can use it with its own copy of three.
export const AVI_DIR = 'models/avi/';
export const AVI_BODIES = ['default', 'jedi', 'greek', 'explorer', 'roman', 'scribe', 'sith', 'grey', 'hoplite'];
export const AVI_HATS = ['cap', 'explorer', 'headband', 'laurel', 'nemes'];
// Rest-pose bounds of the whole model with every outfit and hat (metres, model space). Pages that size
// things from Avi's height use this, so the numbers don't depend on which parts are loaded.
export const AVI_BOX = { min: [-0.3382294896149862, -0.003999963452586397, -0.2030433045990361], max: [0.3381289401325423, 1.3572575661445996, 0.24614475328565824] };

// Rest-pose bounds of the everyday outfit and the ball cap (model space): the hub places accessories from them.
export const AVI_BODY_BOX = { min: [-0.5962345008582394 / 1.95, 6.045993154035672e-8 / 1.95, -0.14387772930976342 / 1.95], max: [0.5961711842149586 / 1.95, 1.7568357254507887 / 1.95, 0.3104782317112957 / 1.95] };
export const AVI_CAP_BOX = { min: [-0.26673823290137394 / 1.95, 2.062392020028122 / 1.95, -0.2887567236245945 / 1.95], max: [0.2705133555412226 / 1.95, 2.4978137301639913 / 1.95, 0.4799822689070336 / 1.95] };

export function aviUrl(base, part) { return base + AVI_DIR + part + '.glb'; } // part: 'core', 'body_jedi', 'hat_cap'

// Move a part's meshes (a loaded gltf.scene) onto the core's skeleton. Returns the nodes it added.
export function attachAviPart(coreScene, partScene) {
  const bones = {}, byName = {};
  coreScene.traverse((o) => { if (o.isBone) bones[o.name] = o; else if (!byName[o.name]) byName[o.name] = o; });
  const moves = [];
  (function walk(o) {
    o.children.forEach((c) => {
      if (c.isBone || c.name === 'Avi_rig') walk(c);
      else moves.push([c, o]);
    });
  })(partScene);
  const added = [];
  moves.forEach(([node, oldParent]) => {
    const parent = oldParent === partScene ? coreScene : (oldParent.isBone ? bones[oldParent.name] : byName[oldParent.name]) || coreScene;
    parent.add(node); // keeps its local transform, as in the single-file model
    node.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) {
        o.skeleton.bones = o.skeleton.bones.map((b) => bones[b.name] || b);
      }
    });
    added.push(node);
  });
  return added;
}

// Load the core plus the listed parts with a GLTFLoader and return one gltf, shaped like the old avi.glb
// (scene with Body_* / Hat_* nodes, animations). parts: ['body_roman', 'hat_laurel'].
export async function loadAvi(loader, base, parts = []) {
  const [core, ...rest] = await Promise.all([loader.loadAsync(aviUrl(base, 'core')), ...parts.map((p) => loader.loadAsync(aviUrl(base, p)).catch(() => null))]);
  rest.forEach((g) => { if (g) attachAviPart(core.scene, g.scene); });
  core.scene.updateMatrixWorld(true);
  return core;
}
