"""Build self-contained offline Bạch Ngọc Kinh R10.3 Riverside (Riverside Volumetric Trees + Chamfered Architecture + Geological Cliffs + Flagstone Stairs)."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
LOCAL_ART = ROOT / 'assets'
UNITY_ART = ROOT.parent / 'Unity_M02_TrueHD2D' / 'Assets' / 'M02' / 'Art'

# Exact curated R7 environment PNG manifest (drops flat cardboard S_Tree_* cutouts in favor of Riverside volumetric 3D puffs!)
R7_ART_FILES = [
    # 7 R6 Studio Seamless Surface Tiles
    'T_Roof_Terracotta.png',
    'T_Roof_Slate.png',
    'T_Wall_Stone.png',
    'T_Wall_PlasterTimber.png',
    'T_Ground_Cobble.png',
    'T_Ground_Meadow.png',
    'T_Ground_Dirt.png',
    # 7 R6 Meadow Grass & Cozy Wildflower Cutouts
    'S_Grass_01_Tuft.png',
    'S_Grass_02_Daisy.png',
    'S_Grass_03_Buttercup.png',
    'S_Grass_04_FernBush.png',
    'S_Grass_05_Bluebell.png',
    'S_Grass_06_ApricotClover.png',
    'S_GrassFlower_Atlas.png',
    # 8 Riverside Volumetric 3D Tree Bark & Painterly Leaf-Puff Clusters
    'T_Tree_Bark.png',
    'S_Puff_Oak.png',
    'S_Puff_Hornbeam.png',
    'S_Puff_Willow.png',
    'S_Puff_Hazel.png',
    'S_Puff_Autumn.png',
    'S_Puff_GoldBirch.png',
    'S_Puff_Pine.png',
    # 4 Riverside Geological Cliff Rock & Dressed Flagstone Stair/Quoin Slabs
    'T_Rock_Bedrock.png',
    'T_Rock_SplitShale.png',
    'T_Rock_MossCap.png',
    'T_Stair_WornFlags.png',
    # 3 Riverside Organic Moss/Lichen/Garland/Fernlet Stone Decals
    'S_Decal_Lichen.png',
    'S_Decal_Garland.png',
    'S_Decal_Fernlet.png',
]


def find_art(filename: str) -> Path:
    for d in (LOCAL_ART, UNITY_ART):
        p = d / filename
        if p.exists():
            return p
    raise FileNotFoundError(f'Missing sprite sheet: {filename}')


SPRITES = {
    'dragon': find_art('S_DragonMaiden_Walk_Iso8_128.png'),
    'luna':   find_art('S_LunaMaiden_Walk_Iso8_128.png'),
}


def read_text(name: str) -> str:
    return (SRC / name).read_text(encoding='utf-8')


def encode_sprites() -> str:
    data = {}
    for key, path in SPRITES.items():
        if not path.exists():
            raise FileNotFoundError(f'Missing sprite sheet: {path}')
        data[key] = 'data:image/png;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
    return 'const heroSpriteData=' + json.dumps(data, separators=(',', ':')) + ';\n'


def encode_environment():
    folder = LOCAL_ART / 'art'
    data, sizes = {}, {}
    if len(set(R7_ART_FILES)) != 29:
        raise ValueError('Expected the 29 original R7 maps')
    for fn in R7_ART_FILES:
        path = folder / fn
        if not path.exists():
            raise FileNotFoundError(f'Missing R7 art PNG: {path}')
        png = path.read_bytes()
        if png[:8] != b'\x89PNG\r\n\x1a\n':
            raise ValueError(f'Invalid PNG header: {path}')
        size = [int.from_bytes(png[k:k+4], 'big') for k in (16, 20)]
        data[path.stem] = 'data:image/png;base64,' + base64.b64encode(png).decode('ascii')
        sizes[path.stem] = size
    return 'const envArtData = ' + json.dumps(data) + ';\nconst artSizes = ' + json.dumps(sizes) + ';\n'


def source_scene():
    data = (ROOT / 'assets_source' / 'meadow04.json').read_text(encoding='utf8')
    meshes = json.loads(data)
    assert len(meshes['trees']) == 6 and len(meshes['rocks']) == 18
    assert sum(map(len, meshes['trees'].values())) == 52 and len(meshes['hedges']) == 16
    textures = {}
    for asset in ('AM_leaves','AM_rock','AM_rockface'):
        raw = (LOCAL_ART / 'art' / (asset + '.png')).read_bytes()
        textures[asset]='data:image/png;base64,'+base64.b64encode(raw).decode('ascii')
    return 'const meadow04='+data+',meadowFiles='+json.dumps(textures)+';'

def build():
    world = read_text('world.json').rstrip()
    routes = read_text('routes.json').rstrip()
    json.loads(world)
    json.loads(routes)
    residents = json.loads(read_text('residents.json'))
    atlas = (LOCAL_ART / 'residents' / 'S_Residents.png').read_bytes()
    if atlas[:8] != b'\x89PNG\r\n\x1a\n' or tuple(int.from_bytes(atlas[i:i+4], 'big') for i in (16,20)) != (1280,1152):
        raise ValueError('Expected the 10 x 9 residents atlas with 128 px cells')
    sprites = 'data:image/png;base64,' + base64.b64encode(atlas).decode('ascii')

    scripts = [
        read_text('terrain.js'),
        f'const layout={world}, paths={routes};\n',
        encode_sprites(), encode_environment(), source_scene(),
        'const residentsData=' + json.dumps(residents, ensure_ascii=False) + ';',
        'const residentsAtlasURI=' + json.dumps(sprites) + ';',
        read_text('art_loader.js'),
        'window.r9Ready = window.r6Ready = (async function startTown(){',
        'const art = await preloadEnvArt(envArtData);',
        read_text('meadow.js'),
        read_text('ground04.js'),
        read_text('river04.js'),
        read_text('foliage.js'),
        read_text('props_pixel.js'),
        read_text('medieval_arch.js'),
        read_text('courtyard.js'),
        read_text('street.js'),
        read_text('woodland.js'),
        read_text('world_build.js'),
        read_text('riverside.js'),
        read_text('effects.js'),
        read_text('party.js'),
        read_text('residents.js'),
        read_text('sound.js'),
        read_text('encounters.js'),
        read_text('navigation.js'),
        read_text('cutaway.js'),
        read_text('layers.js'),
        'await firstFrame;',
        'if (testMode) {',
        (ROOT / 'scripts' / 'capture.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'export.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_play.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_entry.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_details.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_smith.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_life.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'audit_final.js').read_text(encoding='utf-8'),
        (ROOT / 'scripts' / 'reel.js').read_text(encoding='utf-8'),
        'return { capture, auditDetails, auditCoverage, reportTown, exportTown, auditPlay, auditEntry, auditSmith, auditLife, auditFinal, finalState, visitBakery, reelAudio, reelFrame }; }',
        '})().catch(showLoadFailure);',
    ]
    three = (ROOT / 'vendor' / 'three.min.js').read_text(encoding='utf-8')
    licenses = '\n\n'.join((ROOT / 'vendor' / f).read_text(encoding='utf-8') for f in ('THREE-LICENSE.txt', 'WORLD-BUILDER-LICENSE', 'LICENSE_Anime_Meadow.txt'))
    shell = read_text('shell.html').replace('</head>', '<!--\n' + licenses + '\n-->\n</head>')
    out_html = shell.replace('{{THREE}}', three).replace('{{GAME}}', '\n'.join(scripts))
    out_path = ROOT / 'index.html'
    out_path.write_bytes(out_html.encode('utf-8'))
    print(f'BUILT R10.3: {out_path} ({out_path.stat().st_size / 1024:.1f} KB, {len(R7_ART_FILES)} art PNGs)')


if __name__ == '__main__':
    build()
