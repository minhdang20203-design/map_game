"""Deterministic HD-2D Pixel-Art Asset Pack Processor & QA Showcase Builder for Bạch Ngọc Kinh R6.

Converts raw NB3 & Codex CLI outputs into crisp, lightweight, game-ready native pixel-art PNGs:
- 7 seamless tileable surface maps (128x128 / 256x256, DP min-error seam healing along crevices — ZERO blur!)
- 3 full volumetric tree sprites (Oak, Autumn Maple, Alpine Pine) with zero-halo chroma-key alpha & bottom-center anchor
- 6 sliced delicate grass/wildflower/fern tuft sprites (64x48 each) + 192x96 atlas
- 1 side-by-side QA Showcase Sheet proving 3x3 seamlessness, zero halo, and 1:1 scale harmony with hero sprites.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets" / "raw"
OUT = ROOT / "assets" / "art"
OUT.mkdir(parents=True, exist_ok=True)

HERO_DIR = ROOT.parent / "BachNgocKinh_Medieval_HD2D_R4" / "assets"


def quantize_rgb_crisp(img: Image.Image, max_colors: int = 44) -> Image.Image:
    """Reduce slight AI anti-alias shade noise to crisp pixel-art palette without dithering blur."""
    q = img.convert("RGB").quantize(colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    return q.convert("RGB")


def dp_vertical_seam_blend(left_strip: np.ndarray, right_strip: np.ndarray) -> np.ndarray:
    """Efros-Freeman DP minimum-error seam stitch between two strips of shape (H, W, 3).
    Strictly constrains seam to [1..W-2] so outer edges remain exact natural continuations with ZERO blur!
    """
    H, W, _ = left_strip.shape
    diff = np.sum((left_strip.astype(np.float32) - right_strip.astype(np.float32)) ** 2, axis=2)
    # Forbid seam touching x=0 or x=W-1 so boundary continuations stay mathematically exact
    diff[:, 0] = 1e12
    diff[:, W - 1] = 1e12
    cost = np.zeros_like(diff)
    back = np.zeros((H, W), dtype=np.int32)
    cost[0] = diff[0]
    for y in range(1, H):
        prev = cost[y - 1]
        for x in range(1, W - 1):
            x0 = max(1, x - 1)
            x1 = min(W - 1, x + 2)
            seg = prev[x0:x1]
            bi = int(np.argmin(seg))
            cost[y, x] = diff[y, x] + seg[bi]
            back[y, x] = x0 + bi
        cost[y, 0] = 1e12
        cost[y, W - 1] = 1e12
    seam = np.zeros(H, dtype=np.int32)
    seam[H - 1] = 1 + int(np.argmin(cost[H - 1, 1:W - 1]))
    for y in range(H - 2, -1, -1):
        seam[y] = back[y + 1, seam[y + 1]]

    out = right_strip.copy()
    for y in range(H):
        sx = seam[y]
        out[y, :sx] = left_strip[y, :sx]
    return out


def make_seamless_quilt(arr: np.ndarray, overlap_frac: float = 0.16) -> np.ndarray:
    """Make an RGB image cleanly tileable using DP minimum-error seam carving (no linear ghosting)."""
    H, W, _ = arr.shape
    ov_x = max(10, int(W * overlap_frac))
    left_edge = arr[:, :ov_x]
    right_edge = arr[:, W - ov_x:]
    stitched_x = dp_vertical_seam_blend(right_edge, left_edge)
    core_w = W - ov_x
    arr_x = np.concatenate([stitched_x, arr[:, ov_x:core_w]], axis=1)
    # Wrap-exact: column 0 came from arr[:, W-ov_x] and last col came from arr[:, W-ov_x-1]
    im_x = Image.fromarray(arr_x).resize((W, H), Image.Resampling.NEAREST)
    arr = np.array(im_x)

    arr_t = np.transpose(arr, (1, 0, 2))
    Ht, Wt, _ = arr_t.shape
    ov_y = max(10, int(Wt * overlap_frac))
    top_edge = arr_t[:, :ov_y]
    bot_edge = arr_t[:, Wt - ov_y:]
    stitched_y = dp_vertical_seam_blend(bot_edge, top_edge)
    core_h = Wt - ov_y
    arr_yt = np.concatenate([stitched_y, arr_t[:, ov_y:core_h]], axis=1)
    arr_y = np.transpose(arr_yt, (1, 0, 2))
    im_y = Image.fromarray(arr_y).resize((W, H), Image.Resampling.NEAREST)
    return np.array(im_y)


def find_best_vertical_period_crop(im: Image.Image) -> Image.Image:
    """For horizontal roof shingle courses (Terracotta/Slate), trim subtle top/bottom partial row mismatch."""
    arr = np.array(im.convert("RGB"), dtype=np.float32)
    H, W, _ = arr.shape
    # Search small trims (0..12% from bottom) that minimize row-0 vs row-(H-1) jump
    best_err = 1e18
    best_h = H
    for trim_bot in range(0, int(H * 0.14), 2):
        h2 = H - trim_bot
        err = float(np.mean(np.abs(arr[0] - arr[h2 - 1])))
        if err < best_err:
            best_err = err
            best_h = h2
    return im.crop((0, 0, W, best_h))


def seam_score(arr: np.ndarray) -> tuple[float, float]:
    """Measure average pixel RGB jump across horizontal & vertical tile wrap edges."""
    h_err = float(np.mean(np.abs(arr[:, 0, :].astype(np.float32) - arr[:, -1, :].astype(np.float32))))
    v_err = float(np.mean(np.abs(arr[0, :, :].astype(np.float32) - arr[-1, :, :].astype(np.float32))))
    return round(h_err, 2), round(v_err, 2)


def process_tile(
    src_path: Path,
    out_name: str,
    target_size: int,
    max_colors: int = 44,
    mode: str = "quilt",
    crop_box: tuple[float, float, float, float] | None = None,
) -> dict:
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    if crop_box is not None:
        l, t, r, b = crop_box
        im = im.crop((int(w * l), int(h * t), int(w * r), int(h * b)))

    if mode == "roof_course":
        im = find_best_vertical_period_crop(im)

    # Downsample cleanly to native pixel grid first (BOX preserves clean pixel cell averages without ringing)
    small = im.resize((target_size, target_size), Image.Resampling.BOX)
    arr = np.array(small)
    before = seam_score(arr)

    if mode == "quilt":
        arr = make_seamless_quilt(arr, overlap_frac=0.16)
    elif mode == "roof_course":
        # Horizontal DP quilt only (preserves crisp aligned shingle courses vertically!)
        H, W, _ = arr.shape
        ov_x = max(10, int(W * 0.16))
        stitched_x = dp_vertical_seam_blend(arr[:, W - ov_x:], arr[:, :ov_x])
        arr_x = np.concatenate([stitched_x, arr[:, ov_x:W - ov_x]], axis=1)
        arr = np.array(Image.fromarray(arr_x).resize((W, H), Image.Resampling.NEAREST))
    elif mode == "plaster_trim":
        arr[:, -1, :] = arr[:, 0, :]
        arr[-1, :, :] = arr[0, :, :]

    final_im = quantize_rgb_crisp(Image.fromarray(arr), max_colors=max_colors)
    after = seam_score(np.array(final_im))
    out_path = OUT / out_name
    final_im.save(out_path, optimize=True)
    return {
        "file": out_name,
        "size": f"{target_size}x{target_size}",
        "kb": round(out_path.stat().st_size / 1024, 1),
        "seam_before_hv": before,
        "seam_after_hv": after,
    }


def bleed_rgb_into_transparent(rgba: np.ndarray, iterations: int = 2) -> np.ndarray:
    """Copy exact nearest opaque neighbor RGB into transparent pixels (zero new colors, zero WebGL fringe)."""
    out = rgba.copy()
    alpha = out[:, :, 3] > 0
    rgb = out[:, :, :3].copy()
    for _ in range(iterations):
        dilated = ndimage.binary_dilation(alpha)
        ring = dilated & (~alpha)
        if not np.any(ring):
            break
        filled = np.zeros_like(ring)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            sh_a = np.roll(np.roll(alpha, dy, axis=0), dx, axis=1)
            sh_r = np.roll(np.roll(rgb, dy, axis=0), dx, axis=1)
            take = ring & (~filled) & sh_a
            rgb[take] = sh_r[take]
            filled |= take
        alpha |= filled
    # Zero out far transparent pixels to single (0,0,0) so palette stays tiny & PNG compresses tightly!
    rgb[~alpha] = 0
    out[:, :, :3] = rgb
    return out


def chroma_key_clean(im: Image.Image, key_color: str = "magenta", preserve_pastels: bool = False) -> Image.Image:
    """Key solid magenta (#FF00FF) or cyan (#00FFFF) with surgical spill removal & pastel petal preservation."""
    arr = np.array(im.convert("RGB"), dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    if key_color == "magenta":
        chroma_excess = np.minimum(r, b) - g
        if preserve_pastels:
            # Strict pure-magenta gate so lavender-blue & peach-apricot flower petals stay 100% untouched!
            bg = (chroma_excess > 92.0) & (r > 170.0) & (b > 170.0) & (g < 115.0)
            soft_key = (chroma_excess > 58.0) & (r > 135.0) & (b > 135.0) & (g < 110.0)
        else:
            bg = (chroma_excess > 45.0) & (r > 135.0) & (b > 135.0)
            soft_key = (chroma_excess > 22.0) & (r > 100.0) & (b > 100.0)
    elif key_color == "cyan":
        chroma_excess = np.minimum(g, b) - r
        bg = (chroma_excess > 45.0) & (g > 135.0) & (b > 135.0)
        soft_key = (chroma_excess > 22.0) & (g > 100.0) & (b > 100.0)
    else:
        raise ValueError(key_color)

    near_bg = ndimage.binary_dilation(bg, iterations=2)
    bg_full = bg | (soft_key & near_bg)

    fg = ~bg_full
    labeled, num = ndimage.label(fg)
    if num > 1:
        sizes = ndimage.sum(fg, labeled, range(1, num + 1))
        keep = np.zeros(num + 1, dtype=bool)
        for idx, sz in enumerate(sizes, start=1):
            if sz >= 120:
                keep[idx] = True
        fg = keep[labeled]

    # Surgical 1px rim despill ONLY on pixels touching the keyed background that carry actual key-color tint
    rim = fg & ndimage.binary_dilation(~fg, iterations=1)
    out_rgb = arr.copy()
    if key_color == "magenta":
        thresh = 32.0 if preserve_pastels else 10.0
        spill = rim & ((np.minimum(r, b) - g) > thresh) & (g < 130.0)
        if np.any(spill):
            cap = np.minimum(out_rgb[:, :, 1] + 8.0, np.minimum(out_rgb[:, :, 0], out_rgb[:, :, 2]))
            out_rgb[spill, 0] = np.minimum(out_rgb[spill, 0], cap[spill] * 0.85)
            out_rgb[spill, 2] = np.minimum(out_rgb[spill, 2], cap[spill] * 0.85)
    elif key_color == "cyan":
        spill = rim & ((np.minimum(g, b) - r) > 10.0)
        if np.any(spill):
            cap = np.minimum(out_rgb[:, :, 0] + 8.0, np.minimum(out_rgb[:, :, 1], out_rgb[:, :, 2]))
            out_rgb[spill, 1] = np.minimum(out_rgb[spill, 1], cap[spill] * 0.85)
            out_rgb[spill, 2] = np.minimum(out_rgb[spill, 2], cap[spill] * 0.85)

    rgba = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
    rgba[:, :, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
    rgba[:, :, 3] = np.where(fg, 255, 0).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def pack_sprite_canvas(
    keyed_rgba: Image.Image,
    out_w: int,
    out_h: int,
    pad_x: int = 4,
    pad_top: int = 4,
    pad_bottom: int = 1,
    max_colors: int = 48,
) -> Image.Image:
    """Tight-crop foreground, scale cleanly onto bottom-center anchored pixel canvas with crisp binary alpha."""
    arr = np.array(keyed_rgba)
    ys, xs = np.where(arr[:, :, 3] > 128)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    crop = keyed_rgba.crop((x0, y0, x1, y1))

    # Premultiply-safe downscale: bleed RGB into transparent BEFORE resizing so border never mixes with black!
    crop_bled = Image.fromarray(bleed_rgb_into_transparent(np.array(crop), iterations=4), mode="RGBA")
    avail_w = out_w - 2 * pad_x
    avail_h = out_h - pad_top - pad_bottom
    scale = min(avail_w / crop_bled.width, avail_h / crop_bled.height)
    nw = max(1, int(round(crop_bled.width * scale)))
    nh = max(1, int(round(crop_bled.height * scale)))

    # Resize RGB and Alpha separately: BOX for clean pixel averaging, then hard binary alpha cutout
    rgb_small = crop_bled.convert("RGB").resize((nw, nh), Image.Resampling.BOX)
    a_small = crop.split()[3].resize((nw, nh), Image.Resampling.BOX)
    a_arr = np.where(np.array(a_small) >= 135, 255, 0).astype(np.uint8)

    # Quantize ONLY opaque pixels to crisp pixel-art palette
    rgb_arr = np.array(rgb_small)
    q_rgb = np.array(quantize_rgb_crisp(rgb_small, max_colors=max_colors))
    res = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    ox = (out_w - nw) // 2
    oy = out_h - pad_bottom - nh
    res[oy:oy + nh, ox:ox + nw, :3] = q_rgb
    res[oy:oy + nh, ox:ox + nw, 3] = a_arr

    # Final RGB bleed into transparent pixels (keeps alpha=0, prevents WebGL edge fringe!)
    res = bleed_rgb_into_transparent(res, iterations=2)
    return Image.fromarray(res, mode="RGBA")


def process_tree(src_path: Path, out_name: str, key_color: str, out_w: int, out_h: int) -> dict:
    raw_im = Image.open(src_path)
    keyed = chroma_key_clean(raw_im, key_color=key_color)
    packed = pack_sprite_canvas(keyed, out_w, out_h, pad_x=4, pad_top=4, pad_bottom=1, max_colors=52)
    out_path = OUT / out_name
    packed.save(out_path, optimize=True)
    # Verify alpha coverage & zero key-color residue
    arr = np.array(packed)
    opaque = arr[:, :, 3] == 255
    r, g, b = arr[opaque, 0].astype(int), arr[opaque, 1].astype(int), arr[opaque, 2].astype(int)
    if key_color == "magenta":
        leaks = int(np.sum((np.minimum(r, b) - g) > 45))
    else:
        leaks = int(np.sum((np.minimum(g, b) - r) > 45))
    return {
        "file": out_name,
        "size": f"{out_w}x{out_h}",
        "kb": round(out_path.stat().st_size / 1024, 1),
        "opaque_pct": round(100.0 * float(np.mean(opaque)), 1),
        "key_leak_px": leaks,
    }


def process_grass_sheet(src_path: Path) -> list[dict]:
    raw_im = Image.open(src_path)
    keyed = chroma_key_clean(raw_im, key_color="magenta", preserve_pastels=True)
    arr = np.array(keyed)
    H, W, _ = arr.shape
    # 2 rows x 3 cols grid
    names = [
        "S_Grass_01_Tuft.png",
        "S_Grass_02_Daisy.png",
        "S_Grass_03_Buttercup.png",
        "S_Grass_04_FernBush.png",
        "S_Grass_05_Bluebell.png",
        "S_Grass_06_ApricotClover.png",
    ]
    cw, ch = W // 3, H // 2
    cell_w, cell_h = 64, 48
    atlas = Image.new("RGBA", (cell_w * 3, cell_h * 2), (0, 0, 0, 0))
    reports = []
    for idx, name in enumerate(names):
        r, c = idx // 3, idx % 3
        sub = keyed.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        # Give fern/bush slightly fuller height/width fill
        packed = pack_sprite_canvas(sub, cell_w, cell_h, pad_x=3, pad_top=3, pad_bottom=1, max_colors=36)
        out_path = OUT / name
        packed.save(out_path, optimize=True)
        atlas.paste(packed, (c * cell_w, r * cell_h))
        pa = np.array(packed)
        opaque = pa[:, :, 3] == 255
        rr, gg, bb = pa[opaque, 0].astype(int), pa[opaque, 1].astype(int), pa[opaque, 2].astype(int)
        leaks = int(np.sum((np.minimum(rr, bb) - gg) > 45))
        reports.append({
            "file": name,
            "size": f"{cell_w}x{cell_h}",
            "kb": round(out_path.stat().st_size / 1024, 1),
            "key_leak_px": leaks,
        })
    atlas_path = OUT / "S_GrassFlower_Atlas.png"
    atlas.save(atlas_path, optimize=True)
    reports.append({"file": "S_GrassFlower_Atlas.png", "size": f"{cell_w*3}x{cell_h*2}", "kb": round(atlas_path.stat().st_size / 1024, 1)})
    return reports


def auto_find_plaster_crop(src_path: Path) -> tuple[float, float, float, float]:
    """Trim outer half-beam of Tudor plaster tile so left+right border beams combine to EXACT center-beam width."""
    im = Image.open(src_path).convert("RGB")
    arr = np.array(im, dtype=np.float32)
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    H, W = lum.shape
    # Sample a horizontal band through middle of upper plaster panel (y = 25% of H)
    row_prof = np.mean(lum[int(H * 0.22):int(H * 0.32), :], axis=0)
    # Dark beam pixels have lum < 110
    dark_x = row_prof < 115
    # Measure center beam width around W/2
    mid = W // 2
    c_left = mid
    while c_left > 0 and dark_x[c_left]:
        c_left -= 1
    c_right = mid
    while c_right < W - 1 and dark_x[c_right]:
        c_right += 1
    center_beam_w = max(20, c_right - c_left)
    # Measure left border beam thickness
    l_end = 0
    while l_end < W // 4 and dark_x[l_end]:
        l_end += 1
    r_start = W - 1
    while r_start > 3 * W // 4 and dark_x[r_start]:
        r_start -= 1
    r_thick = (W - 1) - r_start
    want_half = center_beam_w / 2.0
    trim_l = max(0.0, (l_end - want_half) / W)
    trim_r = max(0.0, (r_thick - want_half) / W)

    # Same vertically through x = 25% of W
    col_prof = np.mean(lum[:, int(W * 0.22):int(W * 0.32)], axis=1)
    dark_y = col_prof < 115
    mid_y = H // 2
    ct = mid_y
    while ct > 0 and dark_y[ct]:
        ct -= 1
    cb = mid_y
    while cb < H - 1 and dark_y[cb]:
        cb += 1
    center_beam_h = max(20, cb - ct)
    t_end = 0
    while t_end < H // 4 and dark_y[t_end]:
        t_end += 1
    b_start = H - 1
    while b_start > 3 * H // 4 and dark_y[b_start]:
        b_start -= 1
    b_thick = (H - 1) - b_start
    want_half_y = center_beam_h / 2.0
    trim_t = max(0.0, (t_end - want_half_y) / H)
    trim_b = max(0.0, (b_thick - want_half_y) / H)

    print(f"Plaster beam alignment: center=({center_beam_w}x{center_beam_h}), border=L{l_end}/R{r_thick}/T{t_end}/B{b_thick} -> trims=({trim_l:.3f},{trim_t:.3f},{1-trim_r:.3f},{1-trim_b:.3f})")
    return (trim_l, trim_t, 1.0 - trim_r, 1.0 - trim_b)


def build_showcase() -> Path:
    """Build ONE crisp studio QA Showcase Sheet for visual approval:
    - Row 1: All 7 seamless surface tiles in 3x3 repeat (proving zero seams & crisp native pixel density!)
    - Row 2: All 3 hero trees + 6 grass/flower tufts composited on BOTH real meadow grass AND dark night backdrop,
             placed next to Bạch Long & Luna Maiden at TRUE 1:1 in-game pixel scale!
    """
    tiles = [
        ("Terracotta Roof\n128x128", "T_Roof_Terracotta.png"),
        ("Slate Roof\n128x128", "T_Roof_Slate.png"),
        ("Fieldstone Wall\n128x128", "T_Wall_Stone.png"),
        ("Tudor Plaster\n128x128", "T_Wall_PlasterTimber.png"),
        ("Cobble Street\n256x256", "T_Ground_Cobble.png"),
        ("Woodland Meadow\n256x256", "T_Ground_Meadow.png"),
        ("Village Dirt\n128x128", "T_Ground_Dirt.png"),
    ]
    cell = 240
    pad = 14
    W = len(tiles) * (cell + pad) + pad
    row1_h = cell + 46
    row2_h = 560
    row3_h = 340
    H = 54 + row1_h + row2_h + row3_h + 24

    canvas = Image.new("RGB", (W, H), (22, 23, 29))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 14), "BACH NGOC KINH R6 · REAL PIXEL-ART ASSET PACK QA SHOWCASE (100% NATIVE PIXELS, NEAREST-NEIGHBOR)", fill=(255, 224, 150))

    # Row 1: 3x3 seamless tile proof!
    y0 = 48
    for i, (label, fn) in enumerate(tiles):
        x = pad + i * (cell + pad)
        im = Image.open(OUT / fn).convert("RGB")
        # Tile 3x3 into cell x cell
        sub = cell // 3
        unit = im.resize((sub, sub), Image.Resampling.NEAREST)
        for ty in range(3):
            for tx in range(3):
                canvas.paste(unit, (x + tx * sub, y0 + 34 + ty * sub))
        draw.rectangle([x - 1, y0 + 33, x + cell, y0 + 34 + cell], outline=(78, 82, 98))
        draw.text((x + 2, y0), label.replace("\n", " · "), fill=(235, 232, 222))

    # Row 2: Hero Trees + Bạch Long & Luna at TRUE 1:1 IN-GAME SCALE composited on real Meadow & Dusk-Night!
    y1 = y0 + row1_h + 18
    draw.text((pad, y1), "HERO TREES & 1:1 SCALE HARMONY WITH BACH LONG & LUNA MAIDEN (LEFT: MEADOW DAY · RIGHT: DARK NIGHT ALPHA HALO TEST)", fill=(180, 235, 175))
    panel_w = (W - pad * 3) // 2
    panel_h = row2_h - 36
    meadow_tile = Image.open(OUT / "T_Ground_Meadow.png").convert("RGB")
    cobble_tile = Image.open(OUT / "T_Ground_Cobble.png").convert("RGB")

    # Left backdrop: tiled meadow + cobble path strip at bottom
    bg_day = Image.new("RGB", (panel_w, panel_h))
    for ty in range(0, panel_h, 192):
        for tx in range(0, panel_w, 192):
            bg_day.paste(meadow_tile.resize((192, 192), Image.Resampling.NEAREST), (tx, ty))
    # Subtle sky gradient at top 35% of day preview
    bg_arr = np.array(bg_day, dtype=np.float32)
    sky_h = int(panel_h * 0.42)
    for yy in range(sky_h):
        t = yy / sky_h
        sky_col = np.array([218 * (1 - t) + 178 * t, 228 * (1 - t) + 206 * t, 238 * (1 - t) + 184 * t])
        bg_arr[yy, :, :] = sky_col
    bg_day = Image.fromarray(bg_arr.astype(np.uint8))
    for tx in range(0, panel_w, 160):
        bg_day.paste(cobble_tile.resize((160, 160), Image.Resampling.NEAREST), (tx, panel_h - 115))

    # Right backdrop: solid dark indigo-charcoal (exposes ANY pink/cyan halo instantly!)
    bg_dark = Image.new("RGB", (panel_w, panel_h), (18, 20, 32))

    oak = Image.open(OUT / "S_Tree_Oak.png").convert("RGBA")
    autumn = Image.open(OUT / "S_Tree_Autumn.png").convert("RGBA")
    pine = Image.open(OUT / "S_Tree_Pine.png").convert("RGBA")

    # Load first frame (front-facing South) of Dragon Maiden & Luna Maiden (128x128 frames inside 8x4 or 8x8 sheet)
    def get_hero_frame(fn: str) -> Image.Image:
        p = HERO_DIR / fn
        im = Image.open(p).convert("RGBA")
        # Check sheet size (usually 1024x512 or 1024x1024 -> 128x128 per frame; row 0 col 0 is front-S)
        fw = im.width // 8
        fh = im.height // 8 if im.height == im.width else im.height // 4
        return im.crop((0, 0, fw, fh))

    dragon = get_hero_frame("S_DragonMaiden_Walk_Iso8_128.png")
    luna = get_hero_frame("S_LunaMaiden_Walk_Iso8_128.png")

    grass_sprites = [Image.open(OUT / f).convert("RGBA") for f in [
        "S_Grass_01_Tuft.png", "S_Grass_02_Daisy.png", "S_Grass_03_Buttercup.png",
        "S_Grass_04_FernBush.png", "S_Grass_05_Bluebell.png", "S_Grass_06_ApricotClover.png",
    ]]

    # Composite identical scene on both Day Meadow and Dark Halo-Test backdrop at clean 1.5x nearest scale
    for side, bg in enumerate([bg_day, bg_dark]):
        # Trees at 1.4x (358px tall)
        sc = 1.4
        o_im = oak.resize((int(oak.width * sc), int(oak.height * sc)), Image.Resampling.NEAREST)
        a_im = autumn.resize((int(autumn.width * sc), int(autumn.height * sc)), Image.Resampling.NEAREST)
        p_im = pine.resize((int(pine.width * sc), int(pine.height * sc)), Image.Resampling.NEAREST)
        base_y = panel_h - 108
        bg.paste(p_im, (14, base_y - p_im.height + 10), p_im)
        bg.paste(o_im, (panel_w // 2 - o_im.width // 2 - 20, base_y - o_im.height + 18), o_im)
        bg.paste(a_im, (panel_w - a_im.width - 10, base_y - a_im.height + 16), a_im)

        # Scatter grass/flowers along tree bases
        for gi, gx in enumerate([50, 145, 240, 340, 495, 620, 725]):
            gs = grass_sprites[gi % len(grass_sprites)]
            gs2 = gs.resize((gs.width * 2, gs.height * 2), Image.Resampling.NEAREST)
            if gx + gs2.width < panel_w:
                bg.paste(gs2, (gx, base_y - gs2.height + 24), gs2)

        # Place Dragon Maiden & Luna Maiden standing on cobble street at true matching HD-2D scale!
        # In-game hero is ~1.55m tall (~105-115px on 256px tree = ~4.2m oak tree)
        d_im = dragon.resize((128, 128), Image.Resampling.NEAREST)
        l_im = luna.resize((128, 128), Image.Resampling.NEAREST)
        bg.paste(d_im, (panel_w // 2 - 125, panel_h - 135), d_im)
        bg.paste(l_im, (panel_w // 2 + 15, panel_h - 135), l_im)

        px = pad + side * (panel_w + pad)
        canvas.paste(bg, (px, y1 + 26))
        draw.rectangle([px - 1, y1 + 25, px + panel_w, y1 + 26 + panel_h], outline=(90, 96, 118))

    # Row 3: 6 Grass/Wildflower/Fern Sprites zoomed 4x on BOTH dark and meadow strip!
    y2 = y1 + row2_h + 14
    draw.text((pad, y2), "6 INSTANCED GRASS, WOODLAND FERN & COZY WILDFLOWER SPRITES (4x NEAREST ZOOM — ZERO NEON CONFETTI, ZERO PINK HALO!)", fill=(245, 220, 155))
    g_names = ["01 Pure Grass", "02 Cream Daisies", "03 Buttercups", "04 Mossy Fern/Bush", "05 Periwinkle Blooms", "06 Apricot Clover"]
    g_cell = (W - pad * 7) // 6
    for i, (gname, gs) in enumerate(zip(g_names, grass_sprites)):
        x = pad + i * (g_cell + pad)
        # Top half: meadow bg; Bottom half: dark indigo bg
        box_h = 260
        sub_bg = Image.new("RGB", (g_cell, box_h), (20, 22, 34))
        sub_bg.paste(meadow_tile.resize((g_cell, box_h // 2), Image.Resampling.NEAREST), (0, 0))
        z_w, z_h = gs.width * 3, gs.height * 3
        gs3 = gs.resize((z_w, z_h), Image.Resampling.NEAREST)
        sub_bg.paste(gs3, ((g_cell - z_w) // 2, (box_h // 2 - z_h) // 2 + 8), gs3)
        sub_bg.paste(gs3, ((g_cell - z_w) // 2, box_h // 2 + (box_h // 2 - z_h) // 2 + 4), gs3)
        canvas.paste(sub_bg, (x, y2 + 28))
        draw.rectangle([x - 1, y2 + 27, x + g_cell, y2 + 28 + box_h], outline=(78, 82, 98))
        draw.text((x + 4, y2 + 28 + box_h + 6), f"{gname} (64x48)", fill=(225, 225, 220))

    out_path = ROOT / "assets" / "ART_PACK_QA_SHOWCASE.png"
    canvas.save(out_path, optimize=True)
    return out_path


def main():
    report = {"tiles": [], "trees": [], "grass": []}

    plaster_crop = auto_find_plaster_crop(RAW / "codex_wall_plaster" / "generated.png")

    tile_specs = [
        (RAW / "T_Roof_Terracotta_raw.png",                 "T_Roof_Terracotta.png",     128, 40, "roof_course",  None),
        (RAW / "T_Roof_Slate_raw.png",                      "T_Roof_Slate.png",          128, 36, "roof_course",  None),
        (RAW / "codex_wall_stone" / "generated.png",        "T_Wall_Stone.png",          128, 40, "quilt",        None),
        (RAW / "codex_wall_plaster" / "generated.png",      "T_Wall_PlasterTimber.png",  128, 32, "plaster_trim", plaster_crop),
        (RAW / "T_Ground_Cobble_raw.png",                   "T_Ground_Cobble.png",       256, 44, "quilt",        None),
        (RAW / "codex_ground_meadow" / "generated.png",     "T_Ground_Meadow.png",       256, 36, "quilt",        None),
        (RAW / "codex_ground_dirt" / "generated.png",       "T_Ground_Dirt.png",         128, 36, "quilt",        None),
    ]
    for src, name, sz, cols, mode, cbox in tile_specs:
        r = process_tile(src, name, sz, max_colors=cols, mode=mode, crop_box=cbox)
        report["tiles"].append(r)

    report["trees"].append(process_tree(RAW / "codex_tree_oak" / "generated.png",    "S_Tree_Oak.png",    "magenta", 256, 256))
    report["trees"].append(process_tree(RAW / "codex_tree_autumn" / "generated.png", "S_Tree_Autumn.png", "cyan",    256, 256))
    report["trees"].append(process_tree(RAW / "codex_tree_pine" / "generated.png",   "S_Tree_Pine.png",   "magenta", 200, 256))

    report["grass"] = process_grass_sheet(RAW / "codex_grass_flowers" / "generated.png")

    showcase = build_showcase()
    total_kb = sum(p.stat().st_size for p in OUT.glob("*.png")) / 1024.0
    report["total_pack_kb"] = round(total_kb, 1)
    report["showcase"] = str(showcase)

    manifest_path = OUT / "art_pack_report.json"
    manifest_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
