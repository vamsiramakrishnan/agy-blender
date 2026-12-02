// props.js: bespoke 3D props built via antigravity-3d; stand-ins hold their place until installed.
export const PROPS = {
  evidence_capsule: {
    size: [1.5, 0.72, 1.0],
    asset: 'evidence_capsule',
    module: () => import('./agy3d/evidence_capsule/index.js'),
  },
};

const pascal = (s) => s.split('_').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('');

export async function loadProp(entry, renderer) {
  const mod = await entry.module();
  const load = mod['load' + pascal(entry.asset)];
  if (typeof load !== 'function') throw new Error(`${entry.asset}: its loader has no export load${pascal(entry.asset)}`);
  return load({ renderer, baseUrl: new URL(`agy3d/${entry.asset}/`, document.baseURI).href, collision: false });
}
