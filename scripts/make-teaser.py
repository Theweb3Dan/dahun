#!/usr/bin/env python3
"""Dáhùn demo teaser — particle/halftone exponential zoom-out.

Format (Daniel's reference, first style): single continuous centre-locked
zoom-out, fine particle grain on near-black, cream/periwinkle dots, one
accent colour thread (critical red), radial warp transition, no typography
until the minimal end lockup.

Story: stippled lab tube with one red critical dot -> pull back into a
hospital/lab network globe with one red focal pixel -> radial warp ->
abstract phone/Jira panel, muted glyph grid, one lit Dáhùn icon centre ->
hold -> end lockup fades in final second.

Usage:
  python3 make-teaser.py preview   # stills at 0.5/3/5.6/8/9.6s
  python3 make-teaser.py render    # both MP4s via ffmpeg pipe
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

rng = np.random.default_rng(42)
FPS, DUR = 30, 10.0
BG = np.array([5, 7, 13], float)
CREAM = np.array([243, 234, 214], float)
PERI = np.array([185, 203, 239], float)
RED = np.array([230, 57, 70], float)
ROYAL = np.array([36, 91, 255], float)
MUTED = np.array([110, 124, 158], float)
FONT_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FONT_R = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
OUT = os.path.join(os.path.dirname(__file__), "..", "assets")


def seg(p1, p2, n, jitter=0.004):
    t = rng.random((n, 1))
    pts = np.array(p1) + t * (np.array(p2) - np.array(p1))
    return pts + rng.normal(0, jitter, pts.shape)


def arc(c, r, a0, a1, n, ry=None):
    a = rng.uniform(a0, a1, n)
    return np.column_stack([c[0] + r * np.cos(a),
                            c[1] + (ry or r) * np.sin(a)]) \
        + rng.normal(0, 0.003, (n, 2))


def disc(c, r, n):
    a = rng.uniform(0, 2 * np.pi, n)
    rr = r * np.sqrt(rng.random(n))
    return np.column_stack([c[0] + rr * np.cos(a), c[1] + rr * np.sin(a)])


def pack(layers):
    """layers: list of (pts Nx2, colour, alpha) -> arrays"""
    P, C, A = [], [], []
    for pts, col, al in layers:
        P.append(pts)
        C.append(np.tile(col, (len(pts), 1)))
        A.append(np.full(len(pts), al))
    return np.vstack(P), np.vstack(C), np.concatenate(A)


# ---------------------------------------------------------------- scenes
def tube_scene():
    L = []
    # tube walls + rounded bottom + rim
    L.append((seg((-0.15, -0.58), (-0.15, 0.34), 900), CREAM, .95))
    L.append((seg((0.15, -0.58), (0.15, 0.34), 900), CREAM, .95))
    L.append((arc((0, 0.34), 0.15, 0, np.pi, 700), CREAM, .95))
    L.append((arc((0, -0.58), 0.17, 0, 2 * np.pi, 600, ry=0.045), PERI, .9))
    # liquid stipple + meniscus + bubbles
    n = 2600
    x = rng.uniform(-0.135, 0.135, n)
    ytop = 0.02 + 0.02 * np.cos(x / 0.135 * np.pi / 2)
    y = ytop + rng.random(n) * (0.44 - ytop)
    keep = (y < 0.34) | ((x / 0.15) ** 2 + ((y - 0.34) / 0.15) ** 2 < 0.85)
    L.append((np.column_stack([x[keep], y[keep]]), PERI, .55))
    L.append((seg((-0.14, 0.02), (0.14, 0.02), 350), CREAM, .9))
    for bx, by, br in [(-0.07, 0.22, .02), (0.05, 0.3, .015), (0.08, 0.12, .012)]:
        L.append((arc((bx, by), br, 0, 2 * np.pi, 90), CREAM, .8))
    # bench line + abstract silhouettes (heads/shoulders, faint)
    L.append((seg((-0.85, 0.62), (0.85, 0.62), 1400), MUTED, .5))
    for sx in (-0.52, 0.52):
        L.append((arc((sx, 0.18), 0.11, 0, 2 * np.pi, 420), MUTED, .45))
        L.append((arc((sx, 0.62), 0.2, np.pi, 2 * np.pi, 420, ry=0.16), MUTED, .45))
    # ambient dust
    L.append((rng.uniform(-1, 1, (700, 2)) * [1, 0.62], MUTED, .25))
    return pack(L)


def globe_scene(rot):
    n = 4200
    i = np.arange(n)
    phi = np.arccos(1 - 2 * (i + .5) / n)
    theta = np.pi * (1 + 5 ** .5) * i + rot
    x = np.sin(phi) * np.cos(theta)
    y = np.cos(phi)
    z = np.sin(phi) * np.sin(theta)
    front = z > -0.15
    pts = np.column_stack([x[front] * 0.78, y[front] * 0.78])
    cols = np.where(rng.random(len(pts))[:, None] < .55, CREAM, PERI)
    alpha = 0.25 + 0.75 * np.clip((z[front] + .15) / 1.15, 0, 1)
    P, C, A = [pts], [cols], [alpha]
    # latitude rings
    for lat in (-0.55, -0.28, 0.0, 0.28, 0.55):
        r = math.sqrt(max(0.0, 1 - lat * lat)) * 0.78
        ring = arc((0, lat * 0.78), r, 0, 2 * np.pi, 500, ry=r * 0.24)
        P.append(ring); C.append(np.tile(PERI, (500, 1))); A.append(np.full(500, .20))
    # network arcs (quadratic beziers lifted off surface)
    nodes = []
    for _ in range(14):
        a = rng.uniform(0, 2 * np.pi); rr = rng.uniform(.25, .72)
        nodes.append(np.array([rr * math.cos(a), rr * math.sin(a) * .92]))
    for k in range(8):
        p1, p2 = nodes[k % 14], nodes[(k * 5 + 3) % 14]
        mid = (p1 + p2) / 2 * 1.35
        t = np.linspace(0, 1, 160)[:, None]
        curve = (1 - t) ** 2 * p1 + 2 * (1 - t) * t * mid + t ** 2 * p2
        curve += rng.normal(0, .003, curve.shape)
        P.append(curve); C.append(np.tile(CREAM, (160, 1))); A.append(np.full(160, .28))
    for nd in nodes:
        d = disc(nd, .016, 60)
        P.append(d); C.append(np.tile(CREAM, (60, 1))); A.append(np.full(60, .95))
    # ambient dust
    dust = rng.uniform(-1.15, 1.15, (600, 2)) * [1, .62]
    P.append(dust); C.append(np.tile(MUTED, (600, 1))); A.append(np.full(600, .22))
    return np.vstack(P), np.vstack(C), np.concatenate(A)


def phone_scene():
    L = []
    w, h, r = 0.34, 0.62, 0.07  # half extents, corner radius
    # rounded-rect outline
    for sx, sy, a0 in [(1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 3 * np.pi / 2)]:
        L.append((arc((sx * (w - r), sy * (h - r)), r, a0, a0 + np.pi / 2, 220), CREAM, .9))
    L.append((seg((-w + r, -h), (w - r, -h), 500), CREAM, .9))
    L.append((seg((-w + r, h), (w - r, h), 500), CREAM, .9))
    L.append((seg((-w, -h + r), (-w, h - r), 800), CREAM, .9))
    L.append((seg((w, -h + r), (w, h - r), 800), CREAM, .9))
    # notch + panel rows (abstract Jira panel)
    L.append((seg((-0.09, -h + 0.045), (0.09, -h + 0.045), 160), MUTED, .8))
    for ry, rw in [(-0.46, .24), (-0.40, .17)]:
        L.append((seg((-rw, ry), (rw, ry), 320), PERI, .55))
    # clock ring around hero
    L.append((arc((0, -0.08), 0.185, -np.pi / 2, np.pi * 1.15, 700), RED, .85))
    L.append((arc((0, -0.08), 0.185, np.pi * 1.15, np.pi * 1.5, 200), MUTED, .4))
    # muted glyph grid (app icons), hero replaces centre
    for gx in (-0.21, -0.07, 0.07, 0.21):
        for gy in (0.24, 0.40):
            s = 0.045
            for p1, p2 in [((-s, -s), (s, -s)), ((s, -s), (s, s)),
                           ((s, s), (-s, s)), ((-s, s), (-s, -s))]:
                L.append((seg((gx + p1[0], gy + p1[1]), (gx + p2[0], gy + p2[1]), 60), MUTED, .55))
            L.append((disc((gx, gy), .012, 40), MUTED, .6))
    # hero tile: dense royal stipple rounded square + cream ring
    n = 5200
    x = rng.uniform(-0.115, 0.115, n); y = rng.uniform(-0.115, 0.115, n) - 0.08
    keep = (np.abs(x) < 0.085) | (np.abs(y + 0.08) < 0.085) | \
           ((np.abs(x) - 0.085) ** 2 + (np.abs(y + 0.08) - 0.085) ** 2 < 0.03 ** 2)
    L.append((np.column_stack([x[keep], y[keep]]), ROYAL, .95))
    L.append((arc((0, -0.08), 0.062, 0, 2 * np.pi, 650), CREAM, 1.0))
    L.append((arc((0, -0.08), 0.04, 0, 2 * np.pi, 420), CREAM, .85))
    # ambient dust
    L.append((rng.uniform(-1.15, 1.15, (600, 2)) * [1, .62], MUTED, .2))
    return pack(L)


TUBE = tube_scene()
PHONE = phone_scene()
STARS = rng.uniform(-1.3, 1.3, (900, 2)) * [1, .7]


def smooth(a, b, t):
    x = np.clip((t - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def expscale(s0, s1, u):
    return math.exp(math.log(s0) + (math.log(s1) - math.log(s0)) * u)


def frame(t, W, H):
    cx, cy = W / 2, H / 2
    unit = min(W, H) * 0.46  # scene radius unit, centre-safe both ways
    img = np.zeros((H, W, 3), float)

    def splat(P, C, A, scale, dy=0.0, gain=1.0, streak=0.0):
        if gain <= 0.003:
            return
        steps = 7 if streak > 0 else 1
        for k in range(steps):
            s = scale * (1 + streak * k / max(1, steps - 1))
            a = A * gain * (1 - 0.75 * k / max(1, steps - 1)) if steps > 1 else A * gain
            px = cx + P[:, 0] * unit * s
            py = cy + (P[:, 1] * s + dy) * unit
            xi = np.round(px).astype(int); yi = np.round(py).astype(int)
            ok = (xi >= 1) & (xi < W - 1) & (yi >= 1) & (yi < H - 1)
            xi, yi, cc, aa = xi[ok], yi[ok], C[ok], a[ok]
            w = (aa * 255)[:, None] * cc / 255.0
            np.add.at(img, (yi, xi), w)
            np.add.at(img, (yi, xi + 1), w * .45)
            np.add.at(img, (yi + 1, xi), w * .45)
            np.add.at(img, (yi - 1, xi), w * .3)
            np.add.at(img, (yi, xi - 1), w * .3)

    def red_dot(x, y, r, gain, pulse=0.0):
        rr = r * unit * (1 + pulse)
        yy, xx = np.mgrid[int(cy + y * unit - rr * 3):int(cy + y * unit + rr * 3),
                          int(cx + x * unit - rr * 3):int(cx + x * unit + rr * 3)]
        d2 = ((xx - (cx + x * unit)) ** 2 + (yy - (cy + y * unit)) ** 2) / max(rr, 1) ** 2
        glow = np.exp(-d2 * 1.6) * gain
        sub = img[yy.min():yy.max() + 1, xx.min():xx.max() + 1]
        img[yy.min():yy.max() + 1, xx.min():xx.max() + 1] = \
            sub + glow[:, :, None] * RED

    # --- timeline
    # 0-2.2 tube close pull-back; 2.2-5 shrink to globe; 5-6.2 warp;
    # 6.2-8.6 phone rises/settles; 8.6-9 hold; 9-9.35 lockup fade; hold
    pulse = 0.18 * math.sin(t * 5.2)
    if t < 5.0:
        u = smooth(0, 2.2, t)
        s_tube = expscale(1.75, 1.02, u)
        v = smooth(2.0, 4.3, t)
        s_tube = expscale(s_tube, 0.07, v)
        splat(*TUBE, s_tube, gain=1 - smooth(3.4, 4.4, t))
        # red critical dot rides the tube liquid toward centre
        red_dot(0, 0.14 * s_tube, 0.020 * max(s_tube, .35),
                1 - smooth(3.8, 4.6, t), pulse)
        if t > 2.0:
            g = smooth(2.0, 5.0, t)
            globe = globe_scene(rot=0.25 + t * 0.10)
            splat(*globe, expscale(0.30, 1.18, g), gain=smooth(2.0, 2.9, t))
            red_dot(0.05, -0.05, 0.017, smooth(3.6, 4.7, t), pulse)
    elif t < 6.2:  # radial warp
        w = (t - 5.0) / 1.2
        globe = globe_scene(rot=0.75 + t * 0.10)
        splat(*globe, expscale(1.18, 2.8, w * w), gain=(1 - w * .9) * .8,
              streak=0.55 * math.sin(w * np.pi))
        splat(STARS, np.tile(CREAM, (len(STARS), 1)), np.full(len(STARS), .8),
              expscale(0.35, 2.4, w), gain=math.sin(w * np.pi),
              streak=0.9 * math.sin(w * np.pi))
        red_dot(0.05 * (1 + w * 2), -0.05 * (1 + w * 2), 0.016,
                1 - smooth(5.6, 6.2, t), pulse)
    else:
        u = smooth(6.2, 8.6, t)
        rise = (1 - u) * 0.55
        settle = expscale(1.22, 1.0, u)
        lock = smooth(9.0, 9.35, t)
        splat(*PHONE, settle, dy=rise - lock * 0.10, gain=smooth(6.2, 6.9, t))
        # hero red dot lights as phone settles
        red_dot(0, -0.08 * settle + rise - lock * 0.10, 0.020,
                smooth(7.4, 8.4, t), pulse * 0.5)
        if t < 7.2:  # warp residue streaks fade
            splat(STARS, np.tile(PERI, (len(STARS), 1)), np.full(len(STARS), .7),
                  expscale(2.4, 3.2, (t - 6.2)), gain=1 - smooth(6.2, 7.2, t),
                  streak=0.7)

    # grain + vignette
    img += rng.normal(0, 2.2, (H, W, 1))
    yy, xx = np.mgrid[0:H, 0:W]
    vig = 1 - 0.42 * (((xx - cx) / (W * .72)) ** 2 + ((yy - cy) / (H * .72)) ** 2)
    img = BG + img * np.clip(vig, .35, 1)[:, :, None]
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    glow = out.filter(ImageFilter.GaussianBlur(6))
    out = Image.blend(out, Image.fromarray(
        np.clip(np.asarray(out, float) + np.asarray(glow, float) * .55, 0, 255)
        .astype(np.uint8)), 0.65)

    # end lockup — final second only
    lock = smooth(9.0, 9.35, t)
    if lock > 0:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        big = ImageFont.truetype(FONT_B, int(unit * 0.21))
        small = ImageFont.truetype(FONT_R, int(unit * 0.075))
        y0 = cy + unit * 0.78
        d.text((cx, y0), "Dáhùn", font=big, anchor="mm",
               fill=(243, 234, 214, int(255 * lock)))
        d.text((cx, y0 + unit * 0.19), "Critical results, answered.",
               font=small, anchor="mm", fill=(185, 203, 239, int(255 * lock)))
        out = Image.alpha_composite(out.convert("RGBA"), ov).convert("RGB")
    return out


def render(W, H, path, vo=None):
    cmd = ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    if vo:
        cmd += ["-i", vo, "-filter_complex",
                "[1:a]adelay=2900|2900,apad,atrim=0:10[a]",
                "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "160k"]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
            "-preset", "medium", "-movflags", "+faststart", "-t", str(DUR), path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for f in range(int(FPS * DUR)):
        p.stdin.write(np.asarray(frame(f / FPS, W, H), np.uint8).tobytes())
    p.stdin.close(); p.wait()
    print(path, "rc", p.returncode)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "preview"
    if mode == "preview":
        for t in (0.5, 3.0, 4.2, 5.6, 8.0, 9.6):
            frame(t, 1920, 1080).save(f"/tmp/teaser-{t}.png")
            frame(t, 1080, 1920).save(f"/tmp/teaser-v-{t}.png")
        print("previews done")
    else:
        vo = "/tmp/dahun-vo.wav" if os.path.exists("/tmp/dahun-vo.wav") else None
        render(1920, 1080, os.path.join(OUT, "demo-teaser-1920x1080.mp4"), vo)
        render(1080, 1920, os.path.join(OUT, "demo-teaser-1080x1920.mp4"), vo)
