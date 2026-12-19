#!/usr/bin/env python3
"""Bundle adjustment for the west entrance. See docs/ub-geometry.md.
Run with NumPy and SciPy. No network, image or app dependencies.
"""

import json
from math import cos, sin, radians
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

data = json.loads((Path(__file__).resolve().parents[2] / "src/map.json").read_text())
buildings = {b["id"]: np.array(b["points"]) for b in data["buildings"]}
ub = buildings[718914045]
ihm = buildings[64399865]

# Manual labels on 2048 px vr2gen faces. U, A, B, C, D are UB cornices from
# parapet to hedge. I denotes the IHM parapet. Suffixes follow map point order.
# G/M are tower peak/foot, N clear arch apex, F flag tip. Pixel weights allow
# for relief, occlusion and image blur. No architectural heights are constrained.
a224 = [(1, "l", 1409, 971), (2, "l", 2018, 666), (3, "f", 851, 968)]
a232 = [(1, "f", 1050, 738), (2, "f", 1113, 594), (3, "f", 1682, 618)]
a199 = [(4, "b", 489, 456), (0, "b", 682, 262), (1, "b", 1113, 261)]
a230 = [(3, "r", 762, 679), (4, "r", 1047, 669), (0, "r", 1277, 741)]
OBS = []


def obs(key, tag, px, py, sigma=5):
    OBS.append((int(key[:3]), key[3], tag, list((px, py)), sigma))


for key, a in [
    ("224", a224),
    ("232", a232),
    ("230", a230),
    ("199", a199),
    ("079", [(4, "b", 267, 505), (0, "b", 371, 347), (1, "b", 757, 347)]),
    ("234", [(0, "r", 27, 353), (1, "r", 433, 344)]),
]:
    for i, f, x, y in a:
        obs(key + f, "U" + str(i), x, y)
# upper, middle, lower cornices from the same panoramic views
for key, index, vals in [
    ("199b", 0, [(679, 489), (680, 682), (681, 875)]),
    ("199b", 1, [(1114, 489), (1114, 682), (1114, 875)]),
    ("224l", 1, [(1410, 1177), (1410, 1370), (1410, 1560)]),
    ("224f", 3, [(853, 1175), (854, 1367), (854, 1557)]),
    ("230r", 3, [(762, 828), (760, 965), (760, 1100)]),
    ("230r", 4, [(1047, 825), (1047, 966), (1047, 1103)]),
    ("230r", 0, [(1275, 869), (1275, 980), (1275, 1091)]),
    ("232f", 1, [(1051, 841), (1051, 934), (1051, 1027)]),
    ("232f", 2, [(1110, 760), (1102, 904), (1100, 1048)]),
    ("232f", 3, [(1677, 778), (1672, 915), (1668, 1053)]),
    ("234r", 1, [(431, 563), (430, 746)]),
]:
    for j, (u, v) in enumerate(vals):
        obs(key, "ABC"[j] + str(index), u, v, 6)
obs("224d", "C2", 458, 469, 14)
obs("224d", "D2", 622, 607, 28)
obs("224f", "D3", 854, 1763, 18)
obs("232f", "D2", 1099, 1180, 12)
obs("224d", "Chola", 1036, 1061, 9)
for k, v in {
    "079b": [
        ("I0", 1830, 177),
        ("G0", 454, 353),
        ("G1", 1552, 365),
        ("M0", 454, 1083),
        ("M1", 1552, 1083),
        ("F", 1012, 73),
        ("Logo", 1006, 710),
        ("N0", 759, 668),
        ("N1", 1250, 675),
    ],
    "079l": [("I1", 231, 376)],
    "199l": [
        ("I0", 734, 598),
        ("I1", 792, 689),
        ("G0", 214, 78),
        ("G1", 698, 649),
        ("F", 841, 518),
        ("Logo", 524, 750),
        ("N0", 391, 634),
        ("N1", 598, 770),
    ],
    "224l": [("I2", 357, 1825), ("I3", 649, 1844), ("I0", 1027, 1292)],
    "232f": [("I2", 629, 964), ("I3", 741, 965), ("I0", 841, 977)],
    "234r": [("I0", 534, 114), ("I1", 1362, 100), ("G1", 98, 407)],
    "234f": [("G0", 1447, 785), ("Logo", 1684, 956), ("F", 1335, 711), ("N0", 1567, 938), ("N1", 1860, 882)],
}.items():
    for tag, x, y in v:
        obs(
            k,
            tag,
            x,
            y,
            (
                10
                if tag.startswith("N") or tag == "F" or k.startswith("199") and tag.startswith(("I", "G"))
                else 6
            ),
        )
cam_init = {
    79: [-316, -6, 1.45, -90, 0, 0],
    199: [-294, -21, 1.45, -93, 0, 0],
    224: [-130, 1, 54, -5, 0, 0],
    230: [-163, -183, 20, 90, 0, 0],
    232: [-35, 6, 17, -88, 0, 0],
    234: [-316, 20, 5, 0, 0, 0],
}


# parameters 10 UB,4 UB levels, 6 IHM,9 Gate planar,3 Flag,2 Chola
def flat(p):
    ux = p[0:10].reshape(-1, 2)
    uH = p[10:14]
    ix, iz, iy, iL, iW, ang = p[14:20]
    gX, gZ, gA, gW, gh, pW, gP, gH, gL = p[20:29]
    ux0 = np.array((ix, iz))
    ix1 = np.array((-sin(ang), cos(ang))) * iW
    ix2 = np.array((cos(ang), sin(ang))) * iL
    I = np.array([ux0, ux0 + ix1, ux0 + ix1 + ix2, ux0 + ix2])
    g = np.array([gX, gZ])
    gz = np.array([-sin(gA), cos(gA)])
    gx = np.array([-cos(gA), -sin(gA)])
    pnts = {k + str(i): (*v, h) for h, k in zip([*uH, 0.65], "UABCD") for i, v in enumerate(ux)}
    pnts.update({"I" + str(i): (*v, iy) for i, v in enumerate(I)})
    pnts.update({"Chola": (*p[32:34], 0), "F": tuple(p[29:32]), "Logo": (*(g + gx * 1.24), gL)})
    for i, side in enumerate([-1, 1]):
        pnts["G" + str(i)] = (*(g + gx * gP + gz * (side * pW / 2)), gh)
        pnts["M" + str(i)] = (*(g + gx * gP + gz * (side * pW / 2)), 0)
        pnts["N" + str(i)] = (*(g + gx * 1.15 + gz * (side * gW / 2)), gH)
    return pnts


views = list(cam_init)
indices = np.array([views.index(v) for v, f, t, p, s in OBS])
lbls = list(dict.fromkeys(t for v, f, t, p, s in OBS))
rev = np.array([lbls.index(t) for v, f, t, p, s in OBS])
sigmas = np.array([s for v, f, t, p, s in OBS], float)[:, None]
fcs = np.array(["frblud".index(f) for v, f, t, p, s in OBS])
obs_pix = np.array([p for v, f, t, p, s in OBS], float)
initp = np.array(
    [
        *ub.flatten(),
        61,
        44.5,
        29,
        14,
        *ihm[0],
        22.0,
        123,
        15.5,
        0.042,
        -290.285,
        -5.465,
        -0.008,
        13.21,
        19.5,
        28.0,
        1.75,
        11.5,
        10.5,
        -301,
        -6.4,
        20.0,
        -133.4,
        3.5,
        *np.array(list(cam_init.values())).flatten(),
    ]
)


def project_all(p, pts):
    cams = p[34:].reshape(-1, 6)
    xyz = np.array([pts[t] for t in lbls])
    dx, dz, dy = (xyz[rev] - cams[indices, :3]).T
    y, t, r = np.radians(cams[indices, 3:]).T
    rt = np.cos(y) * dx + np.sin(y) * dz
    fw = np.sin(y) * dx - np.cos(y) * dz
    up = np.cos(t) * dy - np.sin(t) * fw
    fw = np.sin(t) * dy + np.cos(t) * fw
    rt, up = rt * np.cos(r) + up * np.sin(r), up * np.cos(r) - rt * np.sin(r)
    a = np.choose(fcs, [rt, -fw, -rt, fw, rt, rt])
    b = np.choose(fcs, [up, up, up, up, -fw, fw])
    d = np.choose(fcs, [fw, rt, -fw, -rt, up, -up])
    return 1024 + 1024 * np.stack([a, -b], 1) / d[:, None]


def fit(initial, omit=None, weights=(4, 4, 3, 1.2, 7, 0.6)):
    ub_sd, ihm_sd, gate_sd, span_sd, chola_sd, tilt_sd = weights
    active = (
        np.array([scene != omit for scene, *_ in OBS])
        if omit != "other"
        else np.array([tag[0] in "UABCD" and tag != "Chola" for _, _, tag, _, _ in OBS])
    )

    def residual(p):
        pts = flat(p)
        cam = p[34:].reshape(-1, 6)
        p_ihm = np.array([pts["I" + str(i)][:2] for i in range(4)])
        # Ground scale and gauge from approximate OSM points. The two road nodes
        # define an approximate center separation. The tower depth prior reflects
        # that the twin gate towers project beyond the inset nameplate.
        priors = np.r_[
            (p[:10] - initp[:10]) / ub_sd,
            (p_ihm - ihm).flatten() / ihm_sd,
            (p[20:22] - initp[20:22]) / gate_sd,
            (p[23] - 13.21) / span_sd,
            (p[26] - 1.72) / 0.52,
            (p[32:34] - initp[32:34]) / chola_sd,
            cam[:, 4:].flatten() / tilt_sd,
            (cam[:2, 2] - 1.56) / 0.28,
        ]
        pixels = (project_all(p, pts) - obs_pix) / sigmas
        return np.r_[priors, pixels[active].flatten()]

    result = least_squares(residual, initial, ftol=1e-7, max_nfev=100)
    if not result.success:
        raise RuntimeError(result.message)
    return result.x


def ray(pose, face, u, v):
    """Unproject a side-face label into the x,z,height world frame."""
    yaw, t, r = map(radians, pose[3:])
    a, b = u / 1024 - 1, 1 - v / 1024
    rt, fw = dict(f=(a, 1), r=(1, -a), b=(-a, -1), l=(-1, a))[face]
    rt, up = rt * cos(r) - b * sin(r), b * cos(r) + rt * sin(r)
    up, fw = cos(t) * up + sin(t) * fw, cos(t) * fw - sin(t) * up
    return np.array([cos(yaw) * rt + sin(yaw) * fw, sin(yaw) * rt - cos(yaw) * fw, up])


def triangulate(cam1, cam2, uv1, uv2):
    a, b = ray(cam1, "r", *uv1), ray(cam2, "f", *uv2)
    s, t = np.linalg.lstsq(np.column_stack((a, -b)), cam2[:3] - cam1[:3], rcond=None)[0]
    return (cam1[:3] + a * s + cam2[:3] + b * t) / 2


def gate_profile(p):
    # Plane through the sandstone arch face, 1.35 m west of center.
    cam = p[34:40]
    origin = p[20:22]
    normal = -np.array([cos(p[22]), sin(p[22])])
    lateral = np.array([normal[1], -normal[0]])
    for u, v in [(612, 805), (931, 805), (1088, 805), (1410, 805), (1000, 543), (1000, 494), (1000, 454)]:
        a = ray(cam, "b", u, v)
        depth = (1.35 - normal @ (cam[:2] - origin)) / (normal @ a[:2])
        xyz = cam[:3] + a * depth
        print((u, v), "lateral distance, height", np.array([lateral @ (xyz[:2] - origin), xyz[2]]))


if __name__ == "__main__":
    np.set_printoptions(precision=2, suppress=True)
    p = fit(initp)
    print("UB", p[:10].reshape(-1, 2), p[10:14])
    print("IHM", p[14:20])
    print("Gate", p[20:29])
    print("Flag, Chola", p[29:34])
    cams = dict(zip(views, p[34:].reshape(-1, 6)))
    for scene, cam in cams.items():
        print(scene, cam)
    errors = np.linalg.norm(project_all(p, flat(p)) - obs_pix, axis=1)
    print("labels", len(OBS), "median, 80th, 95th, max errors (px)", np.percentile(errors, [50, 80, 95, 100]))
    for (v, f, t, uv, _), err in zip(OBS, errors):
        if err > 15:
            print(v, f, t, uv, round(err, 1))
    gate_profile(p)
    print("Possible hotel roof points, separate from the fit")
    for u1, u2 in [((1660, 575), (1391, 786)), ((1530, 653), (1321, 829)), ((1437, 711), (1282, 851))]:
        print(u1, u2, triangulate(cams[79], cams[234], u1, u2))
    print("Omitted panorama / UB, IHM, tower and opening heights")
    for v in views:
        q = fit(p, v)
        print(v, q[[10, 16, 24, 27]])
    print("UB-only fit", fit(p, "other")[10])
    print("Weaker map and leveling weights", fit(p, weights=(5, 5, 5, 2, 9, 1))[[10, 16, 24, 27]])
