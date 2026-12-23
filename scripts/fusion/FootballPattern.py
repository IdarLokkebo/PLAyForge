"""
FootballPattern - Fusion 360 script
Draws the top-view panel layout of a football (truncated icosahedron) as two
sketches on the XY plane: "Football - Pentagons" and "Football - Hexagons".
Each panel is a closed, inset polygon (the gap between panels = groove width),
so every panel is a ready-made profile you can extrude.

How the projection works: the ball pattern is projected straight down (Z) onto
the XY plane. For a sphere that has been flattened in Z (an ellipsoid cap),
the top-view pattern depends ONLY on the horizontal radius, so the same
sketch fits your plate no matter how much it was flattened.

All values in mm.
"""

import math

# ----------------------------- SETTINGS -------------------------------------
BALL_RADIUS   = 60.0      # horizontal radius of the ball the plate came from (mm)
GROOVE_WIDTH  = 1.6       # total gap between panels, seen from above (mm)
TOP_FACE      = "pentagon"  # "pentagon" or "hexagon" in the centre
ROTATE_Z_DEG  = 0.0       # spin the pattern around Z
CENTER_X      = 0.0       # plate centre (mm)
CENTER_Y      = 0.0
SEGMENTS      = 8         # line segments per panel edge (smoothness of curves)
PLATE_RADIUS  = 55.0      # radius of your plate's outer rim, seen from above (mm)
                          # (must be smaller than BALL_RADIUS; the pattern is
                          # drawn ~1 mm past the rim so it trims cleanly)
# ----------------------------------------------------------------------------

PHI = (1 + 5 ** 0.5) / 2


def _norm(v):
    l = math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)
    return (v[0] / l, v[1] / l, v[2] / l)


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _cyclic(v):
    x, y, z = v
    return [(x, y, z), (y, z, x), (z, x, y)]


def _signs(v):
    out = set()
    for sx in (1, -1):
        for sy in (1, -1):
            for sz in (1, -1):
                out.add((v[0] * sx, v[1] * sy, v[2] * sz))
    return out


def truncated_icosahedron():
    """Returns (unit vertices, faces as ordered vertex-index lists)."""
    verts = set()
    for base in [(0, 1, 3 * PHI), (1, 2 + PHI, 2 * PHI), (PHI, 2, 2 * PHI + 1)]:
        for p in _cyclic(base):
            for s in _signs(p):
                verts.add(tuple(round(c, 9) for c in s))
    verts = [_norm(v) for v in sorted(verts)]
    assert len(verts) == 60

    pent_c = set()
    for p in _cyclic((0, 1, PHI)):
        pent_c |= _signs(p)
    hex_c = set(_signs((1, 1, 1)))
    for p in _cyclic((0, PHI, 1 / PHI)):
        hex_c |= _signs(p)

    faces = []
    for centers, n in ((pent_c, 5), (hex_c, 6)):
        for c in centers:
            c = _norm(c)
            idx = sorted(range(60), key=lambda i: -_dot(verts[i], c))[:n]
            # order around the centre
            v0 = verts[idx[0]]
            k = _dot(v0, c)
            ref = _norm((v0[0] - k * c[0], v0[1] - k * c[1], v0[2] - k * c[2]))
            ref2 = _cross(c, ref)
            idx.sort(key=lambda i: math.atan2(_dot(verts[i], ref2), _dot(verts[i], ref)))
            faces.append((c, idx))
    return verts, faces


def _rotation_to_z(d):
    """Rotation matrix taking unit vector d onto +Z."""
    z = (0.0, 0.0, 1.0)
    axis = _cross(d, z)
    s = math.sqrt(_dot(axis, axis))
    c = _dot(d, z)
    if s < 1e-12:
        return [[1, 0, 0], [0, 1, 0], [0, 0, 1]] if c > 0 else [[1, 0, 0], [0, -1, 0], [0, 0, -1]]
    k = (axis[0] / s, axis[1] / s, axis[2] / s)
    K = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]
    KK = [[sum(K[i][m] * K[m][j] for m in range(3)) for j in range(3)] for i in range(3)]
    return [[(1 if i == j else 0) + s * K[i][j] + (1 - c) * KK[i][j] for j in range(3)] for i in range(3)]


def _apply(M, v):
    return tuple(sum(M[i][j] * v[j] for j in range(3)) for i in range(3))


def _inset_once(poly, d):
    n = len(poly)
    normals = []
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ex, ey = b[0] - a[0], b[1] - a[1]
        l = math.hypot(ex, ey)
        normals.append((-ey / l, ex / l))  # inward for CCW
    out = []
    for i in range(n):
        n1, n2 = normals[i - 1], normals[i]
        denom = max(1 + n1[0] * n2[0] + n1[1] * n2[1], 0.25)  # limit sharp-corner miters
        out.append((poly[i][0] + d * (n1[0] + n2[0]) / denom,
                    poly[i][1] + d * (n1[1] + n2[1]) / denom))
    return out


def _inset(poly, d):
    """Inset a CCW polygon by d. Edges that would flip are collapsed.
    Returns None if the panel is too small to survive."""
    poly = list(poly)
    for _ in range(len(poly)):
        if len(poly) < 3:
            return None
        out = _inset_once(poly, d)
        n = len(poly)
        flipped = None
        for i in range(n):
            a, b = poly[i], poly[(i + 1) % n]
            p, q = out[i], out[(i + 1) % n]
            if (b[0] - a[0]) * (q[0] - p[0]) + (b[1] - a[1]) * (q[1] - p[1]) <= 0:
                flipped = i
                break
        if flipped is None:
            clean = []
            for p in out:
                if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > 0.02:
                    clean.append(p)
            if len(clean) > 2 and math.hypot(clean[0][0] - clean[-1][0], clean[0][1] - clean[-1][1]) <= 0.02:
                clean.pop()
            return clean if len(clean) > 2 and _area(clean) > d * d else None
        # collapse the flipped edge to its midpoint
        a, b = poly[flipped], poly[(flipped + 1) % n]
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        j = (flipped + 1) % n
        poly[flipped] = mid
        del poly[j]
    return None


def _area(poly):
    return 0.5 * sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1]
                     for i in range(len(poly)))


def panel_outlines():
    """Returns list of (sides, [(x,y),...]) inset outlines in mm."""
    verts, faces = truncated_icosahedron()
    top = None
    for c, idx in faces:
        if len(idx) == (5 if TOP_FACE == "pentagon" else 6):
            top = c
            break
    M = _rotation_to_z(top)
    a = math.radians(ROTATE_Z_DEG)
    Rz = [[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]
    verts = [_apply(Rz, _apply(M, v)) for v in verts]

    clip_r = min(PLATE_RADIUS + 1.0, BALL_RADIUS * 0.995) / BALL_RADIUS
    zc = math.sqrt(1 - clip_r ** 2)
    result = []
    for _, idx in faces:
        centre_up = _dot(_norm(tuple(sum(verts[i][j] for i in idx) for j in range(3))), (0, 0, 1))
        if max(verts[i][2] for i in idx) <= zc and centre_up <= zc:
            continue
        dense = []
        for k in range(len(idx)):
            v1, v2 = verts[idx[k]], verts[idx[(k + 1) % len(idx)]]
            for s in range(SEGMENTS):
                t = s / SEGMENTS
                dense.append(_norm(tuple(v1[j] * (1 - t) + v2[j] * t for j in range(3))))
        # clip at the rim (panels crossing it get a rim-following edge)
        clipped = []
        n = len(dense)
        for i in range(n):
            a, b = dense[i], dense[(i + 1) % n]
            if a[2] >= zc:
                clipped.append((a, False))
            if (a[2] >= zc) != (b[2] >= zc):
                lo, hi = 0.0, 1.0
                for _ in range(40):
                    mid = (lo + hi) / 2
                    q = _norm(tuple(a[j] * (1 - mid) + b[j] * mid for j in range(3)))
                    if (q[2] >= zc) == (a[2] >= zc):
                        lo = mid
                    else:
                        hi = mid
                clipped.append((q, True))
        sphere_pts = []
        m = len(clipped)
        for i in range(m):
            p, on_rim = clipped[i]
            sphere_pts.append(p)
            nxt, nxt_rim = clipped[(i + 1) % m]
            if on_rim and nxt_rim and m > 2:
                # walk along the rim between exit and entry point
                a0 = math.atan2(p[1], p[0])
                a1 = math.atan2(nxt[1], nxt[0])
                da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
                steps = max(1, int(abs(da) / math.radians(4)))
                for s in range(1, steps):
                    ang = a0 + da * s / steps
                    sphere_pts.append((clip_r * math.cos(ang), clip_r * math.sin(ang), zc))
        if not sphere_pts:  # plate smaller than this (centre) panel: use the rim
            sphere_pts = [(clip_r * math.cos(a), clip_r * math.sin(a), zc)
                          for a in [i * math.pi / 45 for i in range(90)]]
        pts = []
        for p in sphere_pts:
            xy = (CENTER_X + BALL_RADIUS * p[0], CENTER_Y + BALL_RADIUS * p[1])
            if not pts or math.hypot(xy[0] - pts[-1][0], xy[1] - pts[-1][1]) > 1e-3:
                pts.append(xy)
        if math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 1e-4:
            pts.pop()
        if len(pts) < 3:
            continue
        if _area(pts) < 0:
            pts.reverse()
        ins = _inset(pts, GROOVE_WIDTH / 2.0)
        if ins:
            result.append((len(idx), ins))
    return result


def run(context):
    import adsk.core, adsk.fusion, traceback
    app = adsk.core.Application.get()
    ui = app.userInterface
    try:
        design = adsk.fusion.Design.cast(app.activeProduct)
        comp = design.activeComponent
        panels = panel_outlines()
        counts = {}
        for sides, name in ((5, "Football - Pentagons"), (6, "Football - Hexagons")):
            sk = comp.sketches.add(comp.xYConstructionPlane)
            sk.name = name
            sk.isComputeDeferred = True
            lines = sk.sketchCurves.sketchLines
            n = 0
            for s, poly in panels:
                if s != sides:
                    continue
                # Fusion API works in cm
                sp = [sk.sketchPoints.add(adsk.core.Point3D.create(x / 10.0, y / 10.0, 0)) for x, y in poly]
                for i in range(len(sp)):
                    lines.addByTwoPoints(sp[i], sp[(i + 1) % len(sp)])
                n += 1
            sk.isComputeDeferred = False
            counts[name] = n
        ui.messageBox("Done.\n" + "\n".join("%s: %d panels" % kv for kv in counts.items()))
    except Exception:
        ui.messageBox("Failed:\n{}".format(traceback.format_exc()))


if __name__ == "__main__":
    # quick self-test outside Fusion
    ps = panel_outlines()
    print(len(ps), "panels", sum(1 for s, _ in ps if s == 5), "pentagons")
