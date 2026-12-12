#!/usr/bin/env python3
"""Generate Dáhùn brand assets from assets/brand-tokens.json.

Palette: soft periwinkle base + royal-blue accent (reference 2 system).
Typography treatment (Daniel, 12 Dec 2026): reference 1 style — huge
bold ink grotesque, tight tracking/leading, stacked lockup, small
uppercase eyebrow labels, blue accent dot, pill CTA. Our own words
only; no reference branding/copy/photos/layout copied. To swap
colours/fonts: edit assets/brand-tokens.json only, re-run.
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOKENS = json.loads((ROOT / "assets/brand-tokens.json").read_text())
C = TOKENS["color"]
FONT_BOLD = TOKENS["type"]["fontBoldPath"]
FONT_DISPLAY = TOKENS["type"].get("fontDisplayPath", FONT_BOLD)
FONT_REG = TOKENS["type"]["fontRegularPath"]


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def icon_svg():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="Dáhùn">
  <!-- Dáhùn icon: answering ring + critical dot. Colours from assets/brand-tokens.json (periwinkle base + royal accent). -->
  <rect x="2" y="2" width="92" height="92" rx="20" fill="{C['brandPrimary']}"/>
  <path d="M30 74 L24 88 L44 78 Z" fill="{C['brandOnPrimary']}"/>
  <circle cx="48" cy="46" r="27" fill="none" stroke="{C['brandOnPrimary']}" stroke-width="11"/>
  <circle cx="48" cy="46" r="8" fill="{C['brandAccentCritical']}"/>
  <circle cx="67" cy="27" r="7" fill="{C['brandAccentCritical']}" stroke="{C['brandPrimary']}" stroke-width="3"/>
</svg>
"""


def draw_icon(size):
    """Draw the icon at 8x and downscale for clean edges at small sizes."""
    ss = 8
    s = size * ss
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = s / 96.0
    d.rounded_rectangle([2 * u, 2 * u, 94 * u, 94 * u], radius=20 * u,
                        fill=hex_rgb(C["brandPrimary"]) + (255,))
    d.polygon([(30 * u, 74 * u), (24 * u, 88 * u), (44 * u, 78 * u)],
              fill=hex_rgb(C["brandOnPrimary"]) + (255,))
    r, w = 27 * u, 11 * u
    d.ellipse([48 * u - r, 46 * u - r, 48 * u + r, 46 * u + r],
              outline=hex_rgb(C["brandOnPrimary"]) + (255,), width=int(w))
    d.ellipse([40 * u, 38 * u, 56 * u, 54 * u],
              fill=hex_rgb(C["brandAccentCritical"]) + (255,))
    d.ellipse([60 * u, 20 * u, 74 * u, 34 * u],
              fill=hex_rgb(C["brandAccentCritical"]) + (255,),
              outline=hex_rgb(C["brandPrimary"]) + (255,), width=int(3 * u))
    return img.resize((size, size), Image.LANCZOS)


def text_w(d, text, font, tracking=0):
    return sum(d.textlength(ch, font=font) + tracking for ch in text) - tracking


def draw_tracked(d, xy, text, font, fill, tracking=0):
    """Draw text with manual letter-tracking (negative = tight grotesque)."""
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + tracking
    return x


def thumbnail(W=1200, H=800):
    """Ref-1 typography treatment, ref-2 palette, our own words.

    Huge tight ink grotesque stacked lockup, uppercase eyebrow labels,
    blue accent dot, stat-style proof labels, royal pill CTA.
    """
    img = Image.new("RGB", (W, H), hex_rgb(C["mistPeriwinkle"]))
    d = ImageDraw.Draw(img)
    d.ellipse([W - 420, -300, W + 260, 380], fill=hex_rgb(C["deeperPeriwinkle"]))
    m = 48
    d.rounded_rectangle([m, m, W - m, H - m], radius=40, fill=hex_rgb(C["white"]))
    ink, royal, red = hex_rgb(C["ink"]), hex_rgb(C["royalBlue"]), hex_rgb(C["criticalRed"])
    x = 104
    compact = H < 800
    # Eyebrow row: small uppercase labels, wide tracking.
    eyebrow = ImageFont.truetype(FONT_BOLD, 24)
    y = 92 if not compact else 80
    draw_tracked(d, (x, y), "{ FORGE APP FOR JIRA }", eyebrow, royal, tracking=3)
    right = "SPECIALIZED INDUSTRIES"
    draw_tracked(d, (W - x - text_w(d, right, eyebrow, 3), y), right, eyebrow, ink, tracking=3)
    # Icon, top-right under eyebrow.
    icon_size = 196 if not compact else 168
    icon = draw_icon(icon_size)
    img.paste(icon, (W - x - icon_size, y + 52), icon)
    # Huge stacked lockup, tight tracking and leading.
    title = ImageFont.truetype(FONT_DISPLAY, 196 if not compact else 124)
    sub = ImageFont.truetype(FONT_DISPLAY, 86 if not compact else 60)
    ty = y + 40
    title_end = draw_tracked(d, (x - 6, ty), "Dáhùn", title, ink, tracking=-7)
    # Blue accent dot riding the lockup (ref-1 dot detail, our placement).
    dot_x = title_end - (86 if not compact else 62)
    d.ellipse([dot_x, ty + (58 if not compact else 40), dot_x + 32, ty + (90 if not compact else 72)], fill=royal)
    sy = ty + (196 if not compact else 128)
    draw_tracked(d, (x - 3, sy), "Critical results,", sub, ink, tracking=-3)
    end_x = draw_tracked(d, (x - 3, sy + (92 if not compact else 66)), "answered", sub, ink, tracking=-3)
    dot_d = 26 if not compact else 22
    dot_y = sy + (92 if not compact else 66) + (60 if not compact else 42)
    d.ellipse([end_x + 8, dot_y, end_x + 8 + dot_d, dot_y + dot_d], fill=red)
    # Supporting line.
    body = ImageFont.truetype(FONT_REG, 30 if not compact else 26)
    by = sy + (214 if not compact else 148)
    d.text((x, by), "Acknowledgement clock · human read-back · auto-escalation",
           font=body, fill=ink)
    # Stat-style proof labels (our product facts, ref-1 stat treatment).
    stat = ImageFont.truetype(FONT_DISPLAY, 44 if not compact else 36)
    label = ImageFont.truetype(FONT_REG, 22)
    stats = [("15", "min to backup"), ("30", "min to duty mgr"), ("0", "agent acks")]
    sx = x
    stat_y = by + (54 if not compact else 42)
    for num, lab in stats:
        draw_tracked(d, (sx, stat_y), num, stat, royal, tracking=-2)
        nw = text_w(d, num, stat, -2)
        d.text((sx + nw + 8, stat_y + 18), lab, font=label, fill=ink)
        sx += nw + 8 + d.textlength(lab, font=label) + 44
    # Royal pill CTA with white arrow circle.
    pill_y = H - m - (92 if not compact else 84)
    d.rounded_rectangle([x, pill_y, x + 430, pill_y + 64], radius=32, fill=royal)
    cta = ImageFont.truetype(FONT_BOLD, 27)
    d.text((x + 34, pill_y + 17), "The human answers", font=cta, fill=hex_rgb(C["white"]))
    d.ellipse([x + 366, pill_y + 10, x + 410, pill_y + 54], fill=hex_rgb(C["white"]))
    d.text((x + 380, pill_y + 18), "→", font=cta, fill=royal)
    return img


def wrap_lines(d, text, font, max_w):
    lines, cur = [], ""
    for word in text.split():
        trial = f"{cur} {word}".strip()
        if d.textlength(trial, font=font) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def draw_wrapped(d, xy, text, font, fill, max_w, leading):
    x, y = xy
    for line in wrap_lines(d, text, font, max_w):
        d.text((x, y), line, font=font, fill=fill)
        y += leading
    return y


def pill(d, xy, text, font, bg, fg, pad_x=18, h=44):
    x, y = xy
    w = d.textlength(text, font=font) + pad_x * 2
    d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=bg)
    bbox = d.textbbox((0, 0), text, font=font)
    d.text((x + pad_x, y + (h - (bbox[3] - bbox[1])) / 2 - bbox[1]), text, font=font, fill=fg)
    return w


def poster(W=1080, H=1920):
    """9:16 concept poster: reference 2 UI/UX, reference 1 typography.

    UI/UX (Daniel's correction, 12 Dec 2026): soft mist-periwinkle
    gradient ground, airy whitespace, white rounded cards with soft
    shadows, ink text, royal blue only as small accent/CTA, floating
    pill/search elements, calm premium minimal healthcare feel.
    Typography/text treatment: huge bold tight-tracked ink grotesque,
    stacked headline, brace eyebrow, side paragraphs, stats row,
    numbered 01-04 cards, mixed bold/regular statement, pill CTA
    with arrow circle. Own words/branding only.
    """
    royal = hex_rgb(C["royalBlue"])
    ink = hex_rgb(C["ink"])
    white = hex_rgb(C["white"])
    red = hex_rgb(C["criticalRed"])
    amber = hex_rgb(C["warningAmber"])
    green = hex_rgb(C["successGreen"])
    mist = hex_rgb(C["mistPeriwinkle"])
    deeper = hex_rgb(C["deeperPeriwinkle"])
    muted = (71, 85, 105)
    soft_panel = (232, 238, 251)

    # --- Reference-2 ground: mist gradient + soft blurred glows ---
    img = Image.new("RGB", (W, H), mist)
    top, bottom = (227, 235, 250), (199, 213, 242)
    grad = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / (H - 1)
        grad.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t)
                                     for i in range(3)))
    img = grad.resize((W, H))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-260, -300, 460, 420], fill=(36, 91, 255, 52))
    gd.ellipse([700, 180, 1280, 760], fill=(255, 255, 255, 120))
    gd.ellipse([-320, 1180, 340, 1840], fill=(255, 255, 255, 90))
    gd.ellipse([760, 1420, 1320, 1980], fill=(36, 91, 255, 38))
    img = Image.alpha_composite(img.convert("RGBA"),
                                glow.filter(ImageFilter.GaussianBlur(90)))

    def shadow_card(box, radius, fill=(255, 255, 255, 242), blur=28,
                    offset=14, alpha=52):
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle([box[0], box[1] + offset, box[2],
                              box[3] + offset], radius=radius,
                             fill=(36, 58, 110, alpha))
        img.paste(Image.alpha_composite(
            Image.new("RGBA", (W, H), (0, 0, 0, 0)),
            sh.filter(ImageFilter.GaussianBlur(blur))), (0, 0),
            sh.filter(ImageFilter.GaussianBlur(blur)))
        cd = ImageDraw.Draw(img)
        cd.rounded_rectangle(box, radius=radius, fill=fill)
        return cd

    d = ImageDraw.Draw(img)
    m = 48

    # --- Top nav (ref-2 airy header) ---
    icon = draw_icon(44)
    img.paste(icon, (m, 40), icon)
    d = ImageDraw.Draw(img)
    d.text((m + 56, 47), "Dáhùn", font=ImageFont.truetype(FONT_BOLD, 27),
           fill=ink)
    nav = ImageFont.truetype(FONT_BOLD, 20)
    nx = 470
    for item in ("OPEN LOOPS", "READ-BACK", "SOP"):
        draw_tracked(d, (nx, 52), item, nav, ink, tracking=2)
        nx += text_w(d, item, nav, 2) + 42
    pill(d, (W - m - 196, 38), "FORGE APP", nav, white, ink, pad_x=24, h=48)

    # --- Ref-1 typography: brace eyebrow, huge word, side paragraphs ---
    eyebrow = ImageFont.truetype(FONT_BOLD, 25)
    d.text((m, 122), "{Critical result}", font=eyebrow, fill=royal)
    d.line([W - m - 18, 116, W - m - 18, 156], fill=ink, width=5)
    d.line([W - m - 34, 140, W - m - 18, 158], fill=ink, width=5)
    d.line([W - m - 2, 140, W - m - 18, 158], fill=ink, width=5)
    title = ImageFont.truetype(FONT_DISPLAY, 128)
    tw = text_w(d, "Dáhùn", title, -5)
    title_end = draw_tracked(d, ((W - tw) / 2, 118), "Dáhùn", title, ink,
                             tracking=-5)
    d.ellipse([title_end + 14, 218, title_end + 44, 248], fill=royal)
    side = ImageFont.truetype(FONT_REG, 25)
    draw_wrapped(d, (m, 272),
                 "A critical lab result is only safe once a clinician "
                 "answers for it. Phone calls and paper logs leave it "
                 "unanswered.", side, muted, 438, 34)
    draw_wrapped(d, (W - m - 420, 272),
                 "One clock. One owner. Every critical result answered "
                 "on time — or escalated until it is.", side, muted, 420, 34)

    # --- Hero white card: stacked headline + soft dashboard + phone ---
    hero_y, hero_h = 408, 556
    d = shadow_card([m, hero_y, W - m, hero_y + hero_h], 44)
    hx = m + 36
    icon = draw_icon(46)
    img.paste(icon, (hx, hero_y + 28), icon)
    d = ImageDraw.Draw(img)
    d.text((hx + 58, hero_y + 36), "Dáhùn",
           font=ImageFont.truetype(FONT_BOLD, 27), fill=ink)
    nav_font = ImageFont.truetype(FONT_REG, 22)
    nx = hx + 250
    for item in ("Open loops", "Read-back", "SOP"):
        nw = pill(d, (nx, hero_y + 28), item, nav_font, mist, ink,
                  pad_x=20, h=44)
        nx += nw + 14
    # Small royal CTA pill, ref-2 style.
    pill(d, (W - m - 36 - 168, hero_y + 28), "See loops",
         ImageFont.truetype(FONT_BOLD, 22), royal, white, pad_x=26, h=46)

    head = ImageFont.truetype(FONT_DISPLAY, 90)
    draw_tracked(d, (hx - 4, hero_y + 104), "Critical", head, ink, tracking=-4)
    d.rectangle([hx + 148, hero_y + 112, hx + 176, hero_y + 140], fill=white)
    d.ellipse([hx + 150, hero_y + 114, hx + 174, hero_y + 138], fill=royal)
    end_x = draw_tracked(d, (hx - 4, hero_y + 206), "Results", head, ink,
                         tracking=-4)
    d.ellipse([end_x + 12, hero_y + 268, end_x + 42, hero_y + 298], fill=red)
    note = ImageFont.truetype(FONT_REG, 23)
    draw_wrapped(d, (hx + 346, hero_y + 238),
                 "Not only sent — answered, read back, and logged.",
                 note, muted, 104, 29)

    pill_y = hero_y + 330
    d.rounded_rectangle([hx, pill_y, hx + 318, pill_y + 60],
                        radius=30, fill=royal)
    cta = ImageFont.truetype(FONT_BOLD, 25)
    d.text((hx + 30, pill_y + 16), "See open loops", font=cta, fill=white)
    d.ellipse([hx + 262, pill_y + 8, hx + 306, pill_y + 52], fill=white)
    d.text((hx + 275, pill_y + 16), "→", font=cta, fill=royal)

    stat_num = ImageFont.truetype(FONT_DISPLAY, 46)
    stat_lab = ImageFont.truetype(FONT_REG, 21)
    stats = [("15min", "to backup"), ("30min", "to duty mgr"),
             ("0", "agent acks")]
    sx = hx
    for num, lab in stats:
        draw_tracked(d, (sx, hero_y + 424), num, stat_num, royal, tracking=-2)
        d.text((sx + 2, hero_y + 486), lab, font=stat_lab, fill=muted)
        sx += text_w(d, num, stat_num, -2) + 36

    # Soft periwinkle dashboard panel (NOT royal) + white rows.
    panel_x, panel_y, panel_w, panel_h = 548, hero_y + 96, 448, 416
    d.rounded_rectangle([panel_x, panel_y, panel_x + panel_w,
                         panel_y + panel_h], radius=32, fill=soft_panel)
    label = ImageFont.truetype(FONT_BOLD, 21)
    draw_tracked(d, (panel_x + 26, panel_y + 24), "OPEN LOOPS · FICTIONAL",
                 label, royal, tracking=2)
    rows = [
        ("LAB-1042 · K+", "6.8", "18m BREACH", red),
        ("LAB-1043 Na", "112", "9m NEAR", amber),
        ("LAB-1039 Glu", "", "9m ANSWERED", green),
    ]
    row_title = ImageFont.truetype(FONT_BOLD, 24)
    row_sub = ImageFont.truetype(FONT_REG, 21)
    ry = panel_y + 66
    for code, name, wait, dot in rows:
        d.rounded_rectangle([panel_x + 22, ry, 840, ry + 88],
                            radius=18, fill=white)
        d.ellipse([panel_x + 40, ry + 20, panel_x + 62, ry + 42], fill=dot)
        d.text((panel_x + 74, ry + 12), code, font=row_title, fill=ink)
        d.text((panel_x + 74, ry + 46), f"{name} · {wait}" if name else wait,
               font=row_sub, fill=muted)
        ry += 100
    d.text((panel_x + 26, panel_y + panel_h - 44),
           "Median ack 9 min", font=row_sub, fill=muted)

    # Phone mockup: white/periwinkle, soft shadow, light border.
    px, py, pw_, ph = 854, hero_y + 236, 190, 472
    d = shadow_card([px, py, px + pw_, py + ph], 40,
                    fill=(255, 255, 255, 255), blur=24, offset=12, alpha=64)
    d.rounded_rectangle([px, py, px + pw_, py + ph], radius=40,
                        outline=deeper, width=3)
    d.rounded_rectangle([px + 10, py + 10, px + pw_ - 10, py + ph - 10],
                        radius=32, fill=(248, 250, 255, 255))
    d.rounded_rectangle([px + 78, py + 20, px + pw_ - 78, py + 38],
                        radius=9, fill=ink)
    sx2 = px + 24
    draw_tracked(d, (sx2, py + 56), "DÁHÙN PANEL",
                 ImageFont.truetype(FONT_BOLD, 18), royal, tracking=0)
    d.text((sx2, py + 88), "LAB-1042",
           font=ImageFont.truetype(FONT_BOLD, 27), fill=ink)
    d.text((sx2, py + 122), "Potassium", font=row_sub, fill=muted)
    d.text((sx2, py + 150), "6.8",
           font=ImageFont.truetype(FONT_DISPLAY, 52), fill=red)
    d.text((sx2 + 88, py + 184), "mmol/L",
           font=ImageFont.truetype(FONT_REG, 17), fill=muted)
    pill(d, (sx2, py + 218), "BREACH",
         ImageFont.truetype(FONT_BOLD, 19), red, white, pad_x=16, h=40)
    d.text((sx2, py + 272), "18:00",
           font=ImageFont.truetype(FONT_DISPLAY, 48), fill=ink)
    d.text((sx2, py + 338), "minutes waiting",
           font=ImageFont.truetype(FONT_REG, 19), fill=muted)
    d.rounded_rectangle([sx2, py + 372, px + pw_ - 24, py + 418],
                        radius=12, fill=white, outline=deeper, width=3)
    d.text((sx2 + 12, py + 382), "Read back…", font=row_sub, fill=muted)
    btn = ImageFont.truetype(FONT_BOLD, 20)
    btn_text = "Acknowledge"
    d.rounded_rectangle([sx2, py + ph - 58, px + pw_ - 24, py + ph - 18],
                        radius=20, fill=royal)
    d.text((px + (pw_ - d.textlength(btn_text, font=btn)) / 2, py + ph - 50),
           btn_text, font=btn, fill=white)

    # Floating search pill (ref-2 element) across hero bottom-left.
    search_y = hero_y + hero_h - 30
    d = shadow_card([150, search_y, 760, search_y + 64], 32,
                    fill=(255, 255, 255, 248), blur=20, offset=10, alpha=48)
    d.text((186, search_y + 18), "Search open loops…",
           font=ImageFont.truetype(FONT_REG, 24), fill=muted)
    d.line([470, search_y + 18, 470, search_y + 46], fill=deeper, width=3)
    d.text((496, search_y + 18), "Owner · SLA",
           font=ImageFont.truetype(FONT_REG, 24), fill=muted)
    d.ellipse([692, search_y + 8, 744, search_y + 56], fill=royal)
    d.text((708, search_y + 16), "→", font=cta, fill=white)

    # --- Centered statement, mixed bold/regular, ink on mist ---
    stmt_reg = ImageFont.truetype(FONT_REG, 36)
    stmt_bold = ImageFont.truetype(FONT_BOLD, 36)
    stmt_lines = [
        [("We combine a ", stmt_reg), ("ticking clock", stmt_bold),
         (" with a", stmt_reg)],
        [("human read-back", stmt_bold), (" so every critical", stmt_reg)],
        [("result is ", stmt_reg), ("answered", stmt_bold), (".", stmt_reg)],
    ]
    sy = 1036
    for line in stmt_lines:
        lw = sum(d.textlength(t, font=f) for t, f in line)
        lx = (W - lw) / 2
        for text, font in line:
            d.text((lx, sy), text, font=font, fill=ink)
            lx += d.textlength(text, font=font)
        sy += 48

    # --- "How the loop closes" numbered white cards 01-04 ---
    sect = ImageFont.truetype(FONT_DISPLAY, 50)
    d.text((m, 1188), "How the loop closes", font=sect, fill=ink)
    draw_tracked(d, (W - m - text_w(d, "{01—04}", eyebrow, 2), 1204),
                 "{01—04}", eyebrow, royal, tracking=2)
    steps = [
        ("01", "The clock starts",
         "Critical result lands on the Jira ticket. Timer running."),
        ("02", "Read it back",
         "Clinician notified — must repeat the exact value."),
        ("03", "No answer? Escalate",
         "15 min to backup, 30 min to duty manager."),
        ("04", "Loop closed, logged",
         "Correct read-back closes it. Every step on record."),
    ]
    grid_y, card_h = 1260, 168
    card_w = (W - 2 * m - 20) // 2
    num_font = ImageFont.truetype(FONT_DISPLAY, 48)
    step_title = ImageFont.truetype(FONT_BOLD, 30)
    step_body = ImageFont.truetype(FONT_REG, 25)
    for i, (num, head, body) in enumerate(steps):
        cx = m + (i % 2) * (card_w + 20)
        cy = grid_y + (i // 2) * (card_h + 18)
        d = shadow_card([cx, cy, cx + card_w, cy + card_h], 28,
                        blur=20, offset=10, alpha=40)
        draw_tracked(d, (cx + 26, cy + 16), num, num_font, deeper, tracking=-2)
        d.ellipse([cx + card_w - 50, cy + 24, cx + card_w - 26, cy + 48],
                  fill=red if i == 2 else royal)
        d.text((cx + 26, cy + 72), head, font=step_title, fill=ink)
        draw_wrapped(d, (cx + 26, cy + 108), body, step_body, muted,
                     card_w - 52, 29)

    # --- Bottom "Why Dáhùn" safety card ---
    why_y = grid_y + 2 * card_h + 18 + 22
    d = shadow_card([m, why_y, W - m, why_y + 208], 36, blur=24, alpha=46)
    draw_tracked(d, (m + 36, why_y + 26), "WHY DÁHÙN", label, royal, tracking=3)
    why_title = ImageFont.truetype(FONT_DISPLAY, 44)
    d.text((m + 36, why_y + 60), "The agent reports.", font=why_title, fill=ink)
    d.text((m + 36, why_y + 112), "The human answers.", font=why_title, fill=ink)
    d.text((m + 36, why_y + 168),
           "Rovo can never acknowledge for a clinician.",
           font=ImageFont.truetype(FONT_REG, 27), fill=muted)
    pill_w, pill_h = 340, 60
    pill_x, pill_y = W - m - 36 - pill_w, why_y + 132
    d.rounded_rectangle([pill_x, pill_y, pill_x + pill_w, pill_y + pill_h],
                        radius=pill_h // 2, fill=royal)
    d.text((pill_x + 28, pill_y + 16), "The human answers", font=cta, fill=white)
    d.ellipse([pill_x + pill_w - 52, pill_y + 8, pill_x + pill_w - 8,
               pill_y + 52], fill=white)
    d.text((pill_x + pill_w - 39, pill_y + 16), "→", font=cta, fill=royal)

    footer = ImageFont.truetype(FONT_BOLD, 22)
    foot_text = "SPECIALIZED INDUSTRIES · CODEGEIST 2026"
    draw_tracked(d, ((W - text_w(d, foot_text, footer, 3)) / 2, H - 44),
                 foot_text, footer, muted, tracking=3)
    return img.convert("RGB")


# --- Phase 3: high-fidelity UI design mocks (NOT live screenshots) ---
# Image-2 UI/UX (mist periwinkle, airy white cards, ink, royal accent
# only) + image-1 typography (bold tight grotesque, brace eyebrows,
# stats, pill CTA). Fictional sample IDs only.

MUTED = (71, 85, 105)
SOFT_PANEL = (232, 238, 251)
LINE = (201, 214, 242)


def _pal():
    return {
        "royal": hex_rgb(C["royalBlue"]), "ink": hex_rgb(C["ink"]),
        "white": hex_rgb(C["white"]), "red": hex_rgb(C["criticalRed"]),
        "amber": hex_rgb(C["warningAmber"]), "green": hex_rgb(C["successGreen"]),
        "mist": hex_rgb(C["mistPeriwinkle"]),
        "deeper": hex_rgb(C["deeperPeriwinkle"]),
    }


def _ground(W, H):
    p = _pal()
    top, bottom = (227, 235, 250), (199, 213, 242)
    grad = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / (H - 1)
        grad.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t)
                                     for i in range(3)))
    img = grad.resize((W, H)).convert("RGBA")
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-240, -280, 520, 380], fill=(36, 91, 255, 46))
    gd.ellipse([W - 420, H - 420, W + 260, H + 220], fill=(255, 255, 255, 110))
    return Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(90)))


def _card(img, box, radius=28, fill=(255, 255, 255, 244), blur=24,
          offset=12, alpha=46, outline=None):
    """Glassmorphism card: frosted backdrop blur over the periwinkle
    ground, translucent white fill, 1px translucent white border,
    subtle top highlight, soft shadow. Ink text drawn on top stays
    solid for contrast. (Mock/landing presentation; the live Jira
    UI Kit panel uses native components.)"""
    W, H = img.size
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        [box[0], box[1] + offset, box[2], box[3] + offset],
        radius=radius, fill=(36, 58, 110, alpha))
    blurred = sh.filter(ImageFilter.GaussianBlur(blur))
    img.paste(Image.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 0)),
                                    blurred), (0, 0), blurred)
    # Frost: blur the ground behind the card, masked to rounded rect.
    region = img.crop((box[0], box[1], box[2], box[3])).filter(
        ImageFilter.GaussianBlur(22))
    mask = Image.new("L", region.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, region.width - 1, region.height - 1], radius=radius, fill=255)
    img.paste(region, (box[0], box[1]), mask)
    # Translucent white glass fill + border + top highlight.
    glass = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glass)
    gd.rounded_rectangle(box, radius=radius, fill=(255, 255, 255, 158))
    gd.rounded_rectangle(box, radius=radius, outline=(255, 255, 255, 210),
                         width=2)
    gd.line([box[0] + radius, box[1] + 2, box[2] - radius, box[1] + 2],
            fill=(255, 255, 255, 235), width=3)
    img.paste(Image.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 0)),
                                    glass), (0, 0), glass)
    return ImageDraw.Draw(img)


def _glass_rect(img, box, radius=22, alpha=150):
    """Translucent frosted inner panel, alpha-composited over glass card."""
    W, H = img.size
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.rounded_rectangle(box, radius=radius, fill=(255, 255, 255, alpha))
    od.rounded_rectangle(box, radius=radius, outline=(255, 255, 255, 215),
                         width=2)
    od.line([box[0] + radius, box[1] + 2, box[2] - radius, box[1] + 2],
            fill=(255, 255, 255, 230), width=2)
    img.paste(Image.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 0)),
                                    ov), (0, 0), ov)
    return ImageDraw.Draw(img)


def _lozenge(d, xy, text, bg, fg=(255, 255, 255), size=19):
    font = ImageFont.truetype(FONT_BOLD, size)
    return pill(d, xy, text, font, bg, fg, pad_x=16, h=38)


def _jira_topbar(img, W, crumb):
    p = _pal()
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 72], fill=p["white"])
    d.line([0, 72, W, 72], fill=LINE, width=2)
    # Generic Jira-like mark (not Atlassian's logo): blue rounded square.
    d.rounded_rectangle([28, 18, 64, 54], radius=9, fill=p["royal"])
    d.text((39, 24), "J", font=ImageFont.truetype(FONT_BOLD, 24), fill=p["white"])
    d.text((78, 24), "Jira", font=ImageFont.truetype(FONT_BOLD, 25), fill=p["ink"])
    d.text((150, 27), crumb, font=ImageFont.truetype(FONT_REG, 22), fill=MUTED)
    # Search pill + avatar
    d.rounded_rectangle([W - 430, 16, W - 110, 56], radius=20, fill=SOFT_PANEL)
    d.text((W - 404, 25), "Search", font=ImageFont.truetype(FONT_REG, 21), fill=MUTED)
    d.ellipse([W - 84, 16, W - 44, 56], fill=p["deeper"])
    d.text((W - 71, 25), "D", font=ImageFont.truetype(FONT_BOLD, 21), fill=p["ink"])
    return d


def dashboard_mock(W=1600, H=1000):
    """Dáhùn open-loops project page — design mock, fictional data."""
    p = _pal()
    img = _ground(W, H)
    d = _jira_topbar(img, W, "Projects  /  LAB Laboratory  /  Dáhùn")
    # Sidebar
    d = _card(img, [28, 100, 268, H - 36], radius=28)
    d.text((56, 132), "LAB", font=ImageFont.truetype(FONT_DISPLAY, 34), fill=p["ink"])
    d.text((56, 176), "Laboratory", font=ImageFont.truetype(FONT_REG, 21), fill=MUTED)
    items = ["Board", "Backlog", "Dáhùn loops", "Reports", "Project settings"]
    iy = 238
    for item in items:
        active = item.startswith("Dáhùn")
        if active:
            d.rounded_rectangle([44, iy - 8, 252, iy + 42], radius=14,
                                fill=SOFT_PANEL)
            d.ellipse([60, iy + 8, 76, iy + 24], fill=p["red"])
        d.text((88 if active else 56, iy), item,
               font=ImageFont.truetype(FONT_BOLD if active else FONT_REG, 21),
               fill=p["royal"] if active else p["ink"])
        iy += 62
    d.text((56, H - 120), "Design mock", font=ImageFont.truetype(FONT_BOLD, 19),
           fill=MUTED)
    d.text((56, H - 92), "Fictional data only",
           font=ImageFont.truetype(FONT_REG, 19), fill=MUTED)

    # Main card
    d = _card(img, [296, 100, W - 36, H - 36], radius=36)
    x = 340
    eyebrow = ImageFont.truetype(FONT_BOLD, 21)
    draw_tracked(d, (x, 132), "{ OPEN LOOPS }", eyebrow, p["royal"], tracking=3)
    icon = draw_icon(64)
    img.paste(icon, (W - 140, 124), icon)
    d = ImageDraw.Draw(img)
    head = ImageFont.truetype(FONT_DISPLAY, 56)
    draw_tracked(d, (x - 2, 162), "Critical results, answered", head,
                 p["ink"], tracking=-3)
    d.text((x, 234), "Longest-waiting first. Every loop has one owner — and a next owner.",
           font=ImageFont.truetype(FONT_REG, 24), fill=MUTED)

    # Stats: three spacious glass cards (Daniel spacing pass 12 Dec)
    stats = [("3", "open loops", p["royal"]), ("1", "breach", p["red"]),
             ("9min", "median ack", p["green"])]
    card_w, card_h, gap = 378, 122, 24
    sx = x
    for num, lab, col in stats:
        d = _glass_rect(img, [sx, 282, sx + card_w, 282 + card_h],
                        radius=26, alpha=165)
        draw_tracked(d, (sx + 34, 302), num,
                     ImageFont.truetype(FONT_DISPLAY, 56), col, tracking=-2)
        d.text((sx + 36, 368), lab,
               font=ImageFont.truetype(FONT_REG, 22), fill=MUTED)
        sx += card_w + gap

    # Rows: tall, one hierarchy, breathing room (spacing pass)
    rows = [
        ("LAB-1042 · Potassium 6.8", "Duty consultant owns it · L1 escalated · next: Duty manager in 12 min",
         "18:00", "BREACH", p["red"]),
        ("LAB-1043 · Sodium 112", "Acute medicine registrar · escalates in 1 min",
         "9:00", "NEAR BREACH", p["amber"]),
        ("LAB-1044 · Glucose 1.9", "On-call medical registrar · escalates in 9 min",
         "3:00", "WAITING", p["royal"]),
    ]
    ry = 440
    for title, sub, wait, urg, col in rows:
        d = _glass_rect(img, [x, ry, W - 80, ry + 128], radius=26, alpha=155)
        d.rounded_rectangle([x, ry, x + 12, ry + 128], radius=6, fill=col)
        # Sub-line grouped directly under its LAB title, same x
        d.text((x + 40, ry + 28), title,
               font=ImageFont.truetype(FONT_BOLD, 29), fill=p["ink"])
        d.text((x + 40, ry + 70), sub,
               font=ImageFont.truetype(FONT_REG, 21), fill=MUTED)
        clock_f = ImageFont.truetype(FONT_DISPLAY, 44)
        d.text((W - 122 - d.textlength(wait, font=clock_f), ry + 24), wait,
               font=clock_f, fill=p["ink"])
        _lozenge(d, (W - 122 - (150 if urg == "NEAR BREACH" else 118), ry + 82),
                 urg, col, fg=p["ink"] if col == p["amber"] else p["white"],
                 size=17)
        ry += 148
    d.text((x, ry + 8),
           "The agent reports. The human answers.   ·   SOPs linked from each issue   ·   Design mock",
           font=ImageFont.truetype(FONT_REG, 21), fill=MUTED)
    pill(d, (W - 300, ry - 2), "Audit export",
         ImageFont.truetype(FONT_BOLD, 20), SOFT_PANEL, p["ink"], pad_x=24, h=46)
    return img.convert("RGB")


def panel_mock(W=1200, H=900):
    """Dáhùn issue panel on LAB-1042 — design mock, fictional data."""
    p = _pal()
    img = _ground(W, H)
    d = _jira_topbar(img, W, "LAB  /  LAB-1042")
    # Issue column (muted context)
    d = _card(img, [32, 100, 560, H - 32], radius=32)
    x = 68
    draw_tracked(d, (x, 132), "{ CRITICAL RESULT }",
                 ImageFont.truetype(FONT_BOLD, 20), p["royal"], tracking=3)
    head = ImageFont.truetype(FONT_DISPLAY, 54)
    draw_tracked(d, (x - 2, 164), "Potassium", head, p["ink"], tracking=-3)
    draw_tracked(d, (x - 2, 228), "critical", head, p["ink"], tracking=-3)
    d.ellipse([x + 238, 272, x + 266, 300], fill=p["red"])
    d.text((x, 310), "LAB-1042 · Sample SMP-8841 (fictional)",
           font=ImageFont.truetype(FONT_REG, 22), fill=MUTED)
    fields = [("Status", "Awaiting acknowledgement"),
              ("Assignee", "On-call medical registrar"),
              ("SOP", "Critical potassium SOP")]
    fy = 392
    for lab, val in fields:
        d.text((x, fy), lab, font=ImageFont.truetype(FONT_BOLD, 20), fill=MUTED)
        d.text((x + 150, fy), val, font=ImageFont.truetype(FONT_REG, 22),
               fill=p["royal"] if lab == "SOP" else p["ink"])
        fy += 68
    d = _glass_rect(img, [x, fy + 24, 524, fy + 190], radius=24, alpha=150)
    draw_wrapped(d, (x + 30, fy + 52),
                 "Result raised by the laboratory. Acknowledgement happens "
                 "in the Dáhùn panel — read the value back to close the loop.",
                 ImageFont.truetype(FONT_REG, 22), MUTED, 410, 30)

    # Dáhùn panel (hero)
    px = 592
    d = _card(img, [px, 100, W - 32, H - 32], radius=36, alpha=64)
    ix = px + 36
    icon = draw_icon(52)
    img.paste(icon, (ix, 128), icon)
    d = ImageDraw.Draw(img)
    d.text((ix + 66, 132), "Dáhùn", font=ImageFont.truetype(FONT_BOLD, 30),
           fill=p["ink"])
    d.text((ix + 66, 166), "Critical results, answered",
           font=ImageFont.truetype(FONT_REG, 20), fill=MUTED)
    _lozenge(d, (W - 210, 136), "BREACH", p["red"], size=20)

    d.text((ix, 214), "Potassium", font=ImageFont.truetype(FONT_BOLD, 28),
           fill=p["ink"])
    d.text((ix + 190, 218), "SMP-8841", font=ImageFont.truetype(FONT_REG, 22),
           fill=MUTED)
    draw_tracked(d, (ix - 2, 250), "6.8", ImageFont.truetype(FONT_DISPLAY, 92),
                 p["red"], tracking=-4)
    d.text((ix + 170, 312), "mmol/L", font=ImageFont.truetype(FONT_REG, 24),
           fill=MUTED)
    draw_tracked(d, (W - 300, 262), "18:00",
                 ImageFont.truetype(FONT_DISPLAY, 72), p["ink"], tracking=-3)
    d.text((W - 296, 342), "minutes waiting",
           font=ImageFont.truetype(FONT_REG, 20), fill=MUTED)

    roles = [("Now owns it", "Duty consultant · L1"),
             ("Next escalation", "Duty manager in 12 min"),
             ("SOP", "Critical potassium SOP")]
    ry = 376
    for lab, val in roles:
        d.text((ix, ry), lab, font=ImageFont.truetype(FONT_BOLD, 20), fill=MUTED)
        d.text((ix + 190, ry), val, font=ImageFont.truetype(FONT_REG, 22),
               fill=p["royal"] if lab == "SOP" else p["ink"])
        ry += 44

    # Read-back form
    d = _glass_rect(img, [ix, ry + 12, W - 68, ry + 76], radius=18, alpha=175)
    d.text((ix + 24, ry + 33), "Read back the value you received…",
           font=ImageFont.truetype(FONT_REG, 22), fill=MUTED)
    by = ry + 92
    d.rounded_rectangle([ix, by, W - 68, by + 58], radius=29, fill=p["royal"])
    btn = "Acknowledge with read-back"
    bf = ImageFont.truetype(FONT_BOLD, 25)
    d.text((px + (W - 32 - px - d.textlength(btn, font=bf)) / 2, by + 15),
           btn, font=bf, fill=p["white"])
    d.text((ix, by + 72), "Human read-back only. The agent can never acknowledge.",
           font=ImageFont.truetype(FONT_REG, 19), fill=MUTED)

    # Timeline
    ty = by + 108
    draw_tracked(d, (ix, ty), "TIMELINE", ImageFont.truetype(FONT_BOLD, 18),
                 MUTED, tracking=3)
    steps = [("0:00", "Raised · registrar notified", p["royal"]),
             ("15:00", "Escalated to Duty consultant", p["red"]),
             ("18:00", "Still unanswered", p["red"])]
    ty += 38
    for t, lab, col in steps:
        d.ellipse([ix + 4, ty + 6, ix + 20, ty + 22], fill=col)
        d.text((ix + 36, ty), t, font=ImageFont.truetype(FONT_BOLD, 20),
               fill=p["ink"])
        d.text((ix + 130, ty), lab, font=ImageFont.truetype(FONT_REG, 21),
               fill=MUTED)
        ty += 36
    return img.convert("RGB")


def rovo_mock(W=1200, H=900):
    """Rovo agent chat — design mock, fictional data."""
    p = _pal()
    img = _ground(W, H)
    d = _card(img, [100, 18, W - 100, H - 18], radius=40, alpha=56)
    x = 160
    icon = draw_icon(48)
    img.paste(icon, (x, 40), icon)
    d = ImageDraw.Draw(img)
    d.text((x + 64, 40), "Rovo · Dáhùn agent",
           font=ImageFont.truetype(FONT_BOLD, 28), fill=p["ink"])
    d.text((x + 64, 76), "Read-only reporting · fictional demo data",
           font=ImageFont.truetype(FONT_REG, 19), fill=MUTED)
    _lozenge(d, (W - 330, 46), "READ-ONLY", SOFT_PANEL, fg=p["royal"], size=18)
    d.line([x, 108, W - 160, 108], fill=LINE, width=2)

    def user_bubble(y, text):
        font = ImageFont.truetype(FONT_REG, 24)
        w = d.textlength(text, font=font) + 52
        bx = W - 160 - w
        d.rounded_rectangle([bx, y, W - 160, y + 52], radius=26, fill=p["royal"])
        d.text((bx + 26, y + 13), text, font=font, fill=p["white"])
        return y + 52

    y = user_bubble(124, "Which critical results are still open?") + 16
    # Agent answer card — tall, with spaced LAB rows (Daniel, 12 Dec).
    # Space for the restored input pill comes from the header/bubbles/
    # refusal/safety sizing, not from squeezing these rows.
    d = _glass_rect(img, [x, y, W - 300, y + 368], radius=28, alpha=155)
    draw_tracked(d, (x + 36, y + 28), "{ 3 OPEN LOOPS · 1 BREACH }",
                 ImageFont.truetype(FONT_BOLD, 19), p["royal"], tracking=2)
    lines = [
        ("LAB-1042 · Potassium 6.8", "18 min · BREACH · Duty consultant owns it"),
        ("LAB-1043 · Sodium 112", "9 min · near breach · escalates in 1 min"),
        ("LAB-1044 · Glucose 1.9", "3 min · waiting · on-call registrar"),
    ]
    # Each sub-line sits directly under its own LAB title (same x, tight
    # gap); the larger gap falls between lab groups (Daniel, 12 Dec).
    ly = y + 72
    for title, sub in lines:
        d.ellipse([x + 32, ly + 8, x + 50, ly + 26],
                  fill=p["red"] if "1042" in title else
                  p["amber"] if "1043" in title else p["royal"])
        d.text((x + 68, ly), title, font=ImageFont.truetype(FONT_BOLD, 24),
               fill=p["ink"])
        d.text((x + 68, ly + 34), sub, font=ImageFont.truetype(FONT_REG, 21),
               fill=MUTED)
        ly += 88
    d.text((x + 68, ly - 14), "Median acknowledgement: 9 min.",
           font=ImageFont.truetype(FONT_REG, 21), fill=MUTED)
    y += 386

    y = user_bubble(y, "Can you acknowledge LAB-1042 for me?") + 12
    d = _glass_rect(img, [x, y, W - 300, y + 76], radius=28, alpha=170)
    draw_wrapped(d, (x + 32, y + 13),
                 "I can't acknowledge for a clinician. A human must read "
                 "back 6.8 mmol/L in the Dáhùn issue panel.",
                 ImageFont.truetype(FONT_REG, 22), p["ink"], 620, 29)
    y += 88
    # Safety band
    d.rounded_rectangle([x, y, W - 160, y + 44], radius=22, fill=p["ink"])
    safety = "The agent reports. The human answers."
    sf = ImageFont.truetype(FONT_BOLD, 23)
    d.text(((W - d.textlength(safety, font=sf)) / 2, y + 10), safety,
           font=sf, fill=p["white"])
    y += 58
    # Restored chat input pill (Daniel, 12 Dec): frosted glass, muted
    # placeholder, royal send-arrow circle.
    d = _glass_rect(img, [x, y, W - 160, y + 66], radius=33, alpha=185)
    d.text((x + 34, y + 20), "Ask Dáhùn…",
           font=ImageFont.truetype(FONT_REG, 24), fill=MUTED)
    cx, cy, r = W - 160 - 40, y + 33, 24
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=p["royal"])
    d.line([cx, cy + 11, cx, cy - 10], fill=p["white"], width=4)
    d.line([cx - 8, cy - 3, cx, cy - 12], fill=p["white"], width=4)
    d.line([cx + 8, cy - 3, cx, cy - 12], fill=p["white"], width=4)
    return img.convert("RGB")


def gallery_canvas(img, W=1600, H=1000):
    """Pad a mock onto a consistent gallery canvas (mist ground)."""
    if img.size == (W, H):
        return img
    canvas = _ground(W, H).convert("RGB")
    scale = min((W - 80) / img.width, (H - 80) / img.height)
    resized = img.resize((int(img.width * scale), int(img.height * scale)),
                         Image.LANCZOS)
    canvas.paste(resized, ((W - resized.width) // 2, (H - resized.height) // 2))
    return canvas



def pitch_onepager(W=1600, H=2000):
    """Phase 4 pitch one-pager: image-2 UI (periwinkle/glass) +
    image-1 typography. Spacious by design (Daniel: no jam-packing).
    Honest status only; fictional sample IDs."""
    p = _pal()
    img = _ground(W, H)
    d = ImageDraw.Draw(img)
    M = 90  # margin
    # Eyebrows
    d.text((M, 64), "{ Critical result }",
           font=ImageFont.truetype(FONT_REG, 30), fill=MUTED)
    right = "SPECIALIZED INDUSTRIES · HEALTHCARE"
    rf = ImageFont.truetype(FONT_BOLD, 24)
    d.text((W - M - text_w(d, right, rf, 2), 68), right, font=rf,
           fill=MUTED)
    # Lockup: icon + huge name + descriptor
    icon = draw_icon(150)
    img.paste(icon, (M, 130), icon)
    d = ImageDraw.Draw(img)
    draw_tracked(d, (M + 185, 118), "Dáhùn",
                 ImageFont.truetype(FONT_DISPLAY, 168), p["ink"], -4)
    d.ellipse([M + 185 + 452, 118 + 128, M + 185 + 478, 118 + 154],
              fill=p["red"])
    d.text((M + 192, 300), "Critical results, answered.",
           font=ImageFont.truetype(FONT_BOLD, 52), fill=p["royal"])
    d.text((M, 392),
           "Dáhùn means “answer” in Yoruba. A critical lab result isn't "
           "safe until somebody answers for it.",
           font=ImageFont.truetype(FONT_REG, 33), fill=MUTED)

    # Problem card
    y = 478
    d = _card(img, [M, y, W - M, y + 264], radius=32)
    d.text((M + 48, y + 40), "The problem",
           font=ImageFont.truetype(FONT_BOLD, 40), fill=p["ink"])
    draw_wrapped(
        d, (M + 48, y + 104),
        "In many small labs the critical-result handoff is a phone call "
        "and a paper log. If nobody picks up — or the value is heard "
        "wrong — the result sits unanswered while the clock runs, and "
        "nobody can see it.",
        ImageFont.truetype(FONT_REG, 33), MUTED, W - 2 * M - 96, 46)

    # How it works 01-04, 2x2 spacious cards
    y = 788
    d.text((M, y), "How the loop closes",
           font=ImageFont.truetype(FONT_BOLD, 46), fill=p["ink"])
    steps = [
        ("01", "Clock starts",
         "Result raised in Jira; acknowledgement clock and owner roles "
         "are named immediately."),
        ("02", "Human read-back",
         "Clinician reads back the exact value. Wrong value, loop "
         "stays open."),
        ("03", "Auto-escalation",
         "No answer: 15 min to backup, 30 min to duty manager. "
         "Sweep included."),
        ("04", "Closed + logged",
         "Correct read-back closes the loop. Every step lands in an "
         "audit timeline and export."),
    ]
    cw = (W - 2 * M - 36) // 2
    for i, (num, title, body) in enumerate(steps):
        cx = M + (i % 2) * (cw + 36)
        cy = y + 84 + (i // 2) * 272
        d = _card(img, [cx, cy, cx + cw, cy + 240], radius=30)
        d.text((cx + 40, cy + 32), num,
               font=ImageFont.truetype(FONT_BOLD, 44), fill=p["royal"])
        d.text((cx + 40, cy + 94), title,
               font=ImageFont.truetype(FONT_BOLD, 36), fill=p["ink"])
        draw_wrapped(d, (cx + 40, cy + 146), body,
                     ImageFont.truetype(FONT_REG, 28), MUTED, cw - 80, 38)

    # Safety band (ink)
    y = 1436
    d.rounded_rectangle([M, y, W - M, y + 168], radius=32, fill=p["ink"])
    d.text((M + 48, y + 36), "The agent reports. The human answers.",
           font=ImageFont.truetype(FONT_BOLD, 44), fill=p["white"])
    d.text((M + 48, y + 100),
           "Rovo + MCP are read-only. There is no acknowledge action "
           "for an agent to call.",
           font=ImageFont.truetype(FONT_REG, 30), fill=p["deeper"])

    # Fit + edge, two cards
    y = 1624
    for i, (title, body) in enumerate([
        ("Category + bonus fit",
         "Specialized Industries (healthcare) · Rovo Agents · "
         "Atlassian MCP — same read-only actions, stacked."),
        ("Built from the bench",
         "Daniel Okeke, Laboratory Science student, building for the "
         "labs he trains in. Fictional sample IDs only."),
    ]):
        cx = M + i * (cw + 36)
        d = _card(img, [cx, y, cx + cw, y + 216], radius=30)
        d.text((cx + 40, y + 34), title,
               font=ImageFont.truetype(FONT_BOLD, 34), fill=p["ink"])
        draw_wrapped(d, (cx + 40, y + 90), body,
                     ImageFont.truetype(FONT_REG, 29), MUTED, cw - 80, 40)

    # Honest status + stats footer
    y = 1868
    d.text((M, y),
           "Status: Forge scaffold built · 53 tests passing · live "
           "deploy next · deadline 22 Dec, 9:00pm WAT",
           font=ImageFont.truetype(FONT_BOLD, 29), fill=p["ink"])
    d.text((M, y + 52),
           "15min to backup   ·   30min to duty manager   ·   "
           "0 agent acknowledgements   ·   Codegeist 2026",
           font=ImageFont.truetype(FONT_REG, 29), fill=MUTED)
    return img.convert("RGB")


def main():
    (ROOT / "assets").mkdir(exist_ok=True)
    (ROOT / "icons").mkdir(exist_ok=True)
    svg = icon_svg()
    (ROOT / "assets/icon.svg").write_text(svg)
    # Bundled Forge resource copy referenced by manifest.yml
    # (icon: resource:icons;issue-panel.svg).
    (ROOT / "icons/issue-panel.svg").write_text(svg)
    for size in (24, 48, 96, 192, 512):
        draw_icon(size).save(ROOT / f"assets/icon-{size}.png")
    thumbnail(1200, 800).save(ROOT / "assets/devpost-thumbnail-1200x800.png")
    thumbnail(1200, 630).save(ROOT / "assets/social-og-1200x630.png")
    poster(1080, 1920).save(ROOT / "assets/concept-poster-1080x1920.png")
    # Phase 3 design mocks (honestly labelled mocks, not live screenshots)
    dash = dashboard_mock(1600, 1000)
    dash.save(ROOT / "assets/dashboard-mock-1600x1000.png")
    panel = panel_mock(1200, 900)
    panel.save(ROOT / "assets/panel-mock-1200x900.png")
    rovo = rovo_mock(1200, 900)
    rovo.save(ROOT / "assets/rovo-mock-1200x900.png")
    # Devpost gallery set, consistent 1600x1000 canvases
    gallery_canvas(poster(1080, 1920)).save(ROOT / "assets/gallery-1-poster.png")
    gallery_canvas(dash).save(ROOT / "assets/gallery-2-dashboard.png")
    gallery_canvas(panel).save(ROOT / "assets/gallery-3-panel.png")
    gallery_canvas(rovo).save(ROOT / "assets/gallery-4-rovo.png")
    # Phase 4 pitch one-pager
    pitch_onepager(1600, 2000).save(ROOT / "assets/pitch-onepager.png")
    print("assets regenerated from brand-tokens.json")


if __name__ == "__main__":
    main()
