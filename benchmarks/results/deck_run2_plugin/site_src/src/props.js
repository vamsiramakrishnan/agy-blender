// props.js: the hero 3D prop built by antigravity-3d (Blender / Scene IR -> verified three.js GLB).
// Until installed via install_into_project, the world's standIn() renders an equivalent architectural vault.
export const PROPS = {
  vault: {
    size: [2.2, 2.0, 1.6],
    asset: 'evidence_vault',
    module: () => import('./agy3d/evidence_vault/index.js'),
  },
};

const pascal = (s) => s.split('_').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('');

export async function loadProp(entry, renderer) {
  const mod = await entry.module();
  const load = mod['load' + pascal(entry.asset)];
  if (typeof load !== 'function') throw new Error(`${entry.asset}: its loader has no export load${pascal(entry.asset)}`);
  return load({ renderer, baseUrl: new URL(`agy3d/${entry.asset}/`, document.baseURI).href, collision: false });
}
