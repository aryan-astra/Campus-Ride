"""Reproduce the main Tech Park parapet estimate. See docs/tech-geometry.md."""

from itertools import chain
from math import cos, hypot, radians, sin

import numpy as np
from scipy.optimize import least_squares


# x east, z south, height up (m), yaw clockwise from north, pitch, roll (degrees).
# These are starting guesses. The solver can move all six parameters per view.
START = {
    289: [143, -106, 40, 2, 0, 0],
    287: [91, -180, 29, -65, 0, 0],
    290: [74, -99, 16, -94, 0, 0],
}

# Name, x, z, horizontal tolerance (m), observations (scene, face, u, v)
# on 512px cube faces. None marks a bearing only. Control coordinates are a
# snapshot of src/map.json (OpenStreetMap contributors, see docs/map.md).
CONTROLS = [
    ('MBA S', 26.84, -51.91, 4, [(289, 'l', 119, None), (287, 'l', 271, 307), (290, 'f', 44, None)]),
    ('MBA N', 23.34, -108.04, 4, [(289, 'l', 247, 340), (287, 'l', 345, 330), (290, 'f', 322, 335)]),
    ('Arch N', 23.64, -157, 4, [(289, 'l', 355, 339), (287, 'f', 23, 392), (290, 'r', 61, 324)]),
    ('Bio S', 29.55, -188.4, 4, [(289, 'l', 425, 346), (287, 'f', 159, 387), (290, 'r', 149, 305)]),
    ('Bio N', 29.55, -232.38, 4, [(287, 'f', 329, 354), (290, 'r', 195, None)]),
    ('CV SE', 62.43, -244.86, 6, [(289, 'f', 112, 328), (287, 'f', 473, 396), (290, 'r', 258, None)]),
    ('Aud SW', 257.68, -180.68, 7, [(289, 'r', 78, 346)]),
    ('Aud SE', 345.43, -175.08, 7, [(289, 'r', 173, 314), (287, 'b', 158, 293)]),
    ('Clock', 89.3, 6.3, 3, [(289, 'b', 370, None)]),
    ('M NW', 199.49, 219.85, 10, [(289, 'b', 201, None), (287, 'l', 42, None), (290, 'l', 175, None)]),
]
# Each wing is vertical. Both west and east sides share a terrace height and
# a parapet height. Fit both positions without a prior on tower size or depth.
WINGS = [
    ([(289, 'f', 161, 345), (287, 'r', 286, 437)],
     [(289, 'f', 162, 181), (287, 'u', 454, 235), (290, 'r', 347, 136)]),
    ([(289, 'f', 345, 345), (287, 'b', 29, 339)],
     [(289, 'f', 346, 184), (287, 'b', 30, 103), (290, 'b', 12, 136)]),
]
# The two ends of the lowest stair are the height datum.
STAIRS = [
    [(289, 'f', 201, 410), (287, 'b', 197, 443)],
    [(289, 'f', 308, 410), (287, 'b', 176, 370)],
]


def project(pose, point, face, focal=256):
    """Rotate world to camera once, then select a 90 degree cube face."""
    x, z, h, yaw, tilt, roll = pose
    y, t, r = map(radians, (yaw, tilt, roll))
    dx, dz, dy = point[0] - x, point[1] - z, point[2] - h
    right = cos(y) * dx + sin(y) * dz
    front = sin(y) * dx - cos(y) * dz
    up = cos(t) * dy - sin(t) * front
    front = sin(t) * dy + cos(t) * front
    right, up = right * cos(r) + up * sin(r), up * cos(r) - right * sin(r)
    a, b, depth = {
        'f': (right, up, front),
        'r': (-front, up, right),
        'b': (-right, up, -front),
        'l': (front, up, -right),
        'u': (right, -front, up),
    }[face]
    return 256 + focal * a / depth, 256 - focal * b / depth


def fit(drop=None, skip=None, focal=256, grade=0, verbose=False):
    scenes = [s for s in START if s != skip]
    controls = [c for c in CONTROLS if not drop or not c[0].startswith(drop)]
    # Camera poses, ground controls, two ends of the bottom step, two wing
    # positions, terrace and parapet. Only ground controls have a map prior.
    initial = list(chain.from_iterable(START[s] for s in scenes))
    initial += list(chain.from_iterable(c[1:3] for c in controls))
    initial += [132, -172, 160, -172, 109, -209, 183, -208, 4, 70]

    def cameras(params):
        return {s: params[i * 6 : i * 6 + 6] for i, s in enumerate(scenes)}

    def residuals(params, report=False):
        poses = cameras(params)
        errors = [angle / 0.5 for p in poses.values() for angle in p[-2:]]

        def measure(name, point, observations, tolerance):
            for scene, face, u, v in observations:
                if scene not in poses:
                    continue
                a, b = project(poses[scene], point, face, focal)
                offsets = [a - u] if v is None else [a - u, b - v]
                errors.extend(offset / tolerance for offset in offsets)
                if report:
                    print(f'{scene}{face} {name:11s}', np.round(point, 1),
                          'pixel residual', np.round(offsets, 1))

        i = 6 * len(scenes)
        for name, x, z, tolerance, obs in controls:
            a, b = params[i:i + 2]
            errors.extend([(a - x) / tolerance, (b - z) / tolerance])
            measure(name, (a, b, grade), obs, 4)
            i += 2
        for obs in STAIRS:
            measure('step', (*params[i:i + 2], 0), obs, 3)
            i += 2
        for base, roof in WINGS:
            measure('terrace', (*params[i:i + 2], params[-2]), base, 2)
            measure('parapet', (*params[i:i + 2], params[-1]), roof, 2)
            i += 2
        return errors

    solution = least_squares(residuals, initial, loss='soft_l1', ftol=1e-6)
    if not solution.success:
        raise RuntimeError(solution.message)
    poses = cameras(solution.x)
    if verbose:
        for scene, pose in poses.items():
            print(scene, 'pose', np.round(pose, 2))
        residuals(solution.x, report=True)
    return poses, solution.x[-6:]


def checks(poses, west_x, west_z, east_x, east_z, terrace, roof):
    span = hypot(west_x - east_x, west_z - east_z)
    print(f'Wing span {span:.1f} m, terrace {terrace:.1f} m, parapet {roof:.1f} m')
    # In a level upward face, two points at the same height project to
    # a segment of length f * horizontal span / height above camera.
    pixels = hypot(395 - 120, 101 - 86)
    print(f'006u span check with 1.7 m camera {1.7 + 256 * span / pixels:.1f} m')

    for obs in [
        [(289, 'f', 206, 175), (287, 'u', 468, 130), (290, 'r', 393, 127)],
        [(289, 'f', 303, 177), (287, 'b', 19, 58), (290, 'r', 486, 124)],
    ]:
        def corner_errors(point):
            return np.ravel([np.subtract(project(poses[s], point, f), (u, v))
                             for s, f, u, v in obs])

        corner = least_squares(corner_errors, [145, -206, roof])
        if not corner.success:
            raise RuntimeError(corner.message)
        print('Red roof overhang', np.round(corner.x, 1))

    # Where would the south edge of TP2 appear at the model's nominal height?
    for side, x, z in [('SW', 187.27, -168.32), ('SE', 221.41, -168.36)]:
        for scene in poses:
            face = ('f' if side == 'SW' else 'r') if scene == 289 else 'b'
            uv = project(poses[scene], (x, z, 15 * 3.53), face)
            print(f'{scene}{face} predicted TP2 {side}', np.round(uv, 1))


if __name__ == '__main__':
    poses, wing = fit(verbose=True)
    checks(poses, *wing)
    for group in ('MBA', 'Arch', 'Bio', 'CV', 'Aud', 'Clock', 'M NW'):
        print(f'Without {group}, height {fit(drop=group)[1][-1]:.1f} m')
    print(f'Without scene 290, height {fit(skip=290)[1][-1]:.1f} m')
    for f in (253.44, 258.56):
        print(f'Focal length {f:.2f} px, height {fit(focal=f)[1][-1]:.1f} m')
    for g in (-2, 2):
        print(f'Control grade {g:+d} m, height {fit(grade=g)[1][-1]:.1f} m')
