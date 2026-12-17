// Per-pixel outfit tint for avi.glb (Dec 17). Bodies whose material has the glTF extra `tintMask`
// keep their painted colours by default; a tint recolours only the cloth, using the mask stored in
// the base colour texture's alpha channel (1 = cloth). `shadeGain` maps the cloth's median brightness
// to 1, so the chosen colour shows at about its own brightness. Works with Standard and Lambert materials.
// No three.js import: pass a THREE.Color (any object with linear r, g, b) or null for "no tint".
const U = new WeakMap();

export function hasMaskTint(mt) { return !!(mt && mt.userData && mt.userData.tintMask); }

export function setMaskTint(mt, color, gain) {
  if (!mt || !(hasMaskTint(mt) || gain)) return false;
  let u = U.get(mt);
  if (!u) {
    u = { uTint: { value: { r: 1, g: 1, b: 1 } }, uTintOn: { value: 0 }, uGain: { value: gain || mt.userData.shadeGain || 1 } };
    U.set(mt, u);
    mt.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uTintOn;\nuniform float uGain;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        '#include <map_fragment>',
        '#ifdef USE_MAP',
        '{',
        '  float tintA = texture2D( map, vMapUv ).a * uTintOn;',
        '  float lum = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );',
        '  diffuseColor.rgb = mix( diffuseColor.rgb, clamp( lum * uGain, 0.0, 1.6 ) * uTint, tintA );',
        '}',
        '#endif'
      ].join('\n'));
    };
    mt.customProgramCacheKey = () => 'aviMaskTint';
    mt.needsUpdate = true;
  }
  if (color) { u.uTint.value = { r: color.r, g: color.g, b: color.b }; u.uTintOn.value = 1; } else u.uTintOn.value = 0;
  if (mt.color && mt.color.setRGB) mt.color.setRGB(1, 1, 1);
  return true;
}
