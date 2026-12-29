// File export: STL and 3MF.
import { zipSync, strToU8 } from 'fflate';

/** Binary STL from a Manifold solid, in millimetres. */
export function manifoldToStl(manifold, name = 'model') {
  const mesh = manifold.getMesh();
  const n = mesh.numProp;
  const v = mesh.vertProperties;
  const tri = mesh.triVerts;
  const count = tri.length / 3;

  const buffer = new ArrayBuffer(84 + count * 50);
  const view = new DataView(buffer);
  const header = `svg-to-3d-print: ${name}`.slice(0, 80);
  for (let i = 0; i < header.length; i++) view.setUint8(i, header.charCodeAt(i) & 0x7f);
  view.setUint32(80, count, true);

  let o = 84;
  for (let t = 0; t < count; t++) {
    const a = tri[t * 3] * n, b = tri[t * 3 + 1] * n, c = tri[t * 3 + 2] * n;
    const ax = v[a], ay = v[a + 1], az = v[a + 2];
    const bx = v[b], by = v[b + 1], bz = v[b + 2];
    const cx = v[c], cy = v[c + 1], cz = v[c + 2];
    // Face normal
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const wx = cx - ax, wy = cy - ay, wz = cz - az;
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    for (const val of [nx, ny, nz, ax, ay, az, bx, by, bz, cx, cy, cz]) {
      view.setFloat32(o, val, true);
      o += 4;
    }
    view.setUint16(o, 0, true);
    o += 2;
  }
  return new Blob([buffer], { type: 'model/stl' });
}

/**
 * 3MF file from a Manifold solid. 3MF stores the unit (millimetre),
 * so slicers never guess the scale. Bambu Studio, OrcaSlicer,
 * PrusaSlicer and Cura all read it.
 */
export function manifoldTo3mf(manifold, name = 'model') {
  const mesh = manifold.getMesh();
  const n = mesh.numProp;
  const v = mesh.vertProperties;
  const tri = mesh.triVerts;
  const f = (x) => +x.toFixed(5);

  const verts = [];
  for (let i = 0; i < v.length; i += n) {
    verts.push(`<vertex x="${f(v[i])}" y="${f(v[i + 1])}" z="${f(v[i + 2])}"/>`);
  }
  const tris = [];
  for (let i = 0; i < tri.length; i += 3) {
    tris.push(`<triangle v1="${tri[i]}" v2="${tri[i + 1]}" v3="${tri[i + 2]}"/>`);
  }
  const safeName = String(name).replace(/[<>&"]/g, '');
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <metadata name="Application">SVG to 3D Print</metadata>
 <metadata name="Title">${safeName}</metadata>
 <resources>
  <object id="1" name="${safeName}" type="model">
   <mesh>
    <vertices>${verts.join('')}</vertices>
    <triangles>${tris.join('')}</triangles>
   </mesh>
  </object>
 </resources>
 <build>
  <item objectid="1"/>
 </build>
</model>
`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>
`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
`;
  const zip = zipSync({
    '[Content_Types].xml': strToU8(contentTypes),
    '_rels/.rels': strToU8(rels),
    '3D/3dmodel.model': [strToU8(model), { level: 6 }],
  }, { level: 0 });
  return new Blob([zip], { type: 'model/3mf' });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
