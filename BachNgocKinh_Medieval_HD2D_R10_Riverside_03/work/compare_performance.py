"""Replay the project's benchmark unchanged except for the two builds being compared."""
from pathlib import Path
script=Path(__file__).resolve().parents[1]/'scripts/proof.py'
src=script.read_text(encoding='utf8')
before="[('R8',ROOT.parent/'BachNgocKinh_Medieval_HD2D_R8'/'index.html'),('R9',ROOT/'index.html')]"
after="[('R10.2',ROOT.parent/'BachNgocKinh_Medieval_HD2D_R10_Riverside_02'/'index.html'),('R10.3',ROOT/'index.html')]"
assert src.count(before)==1
__file__=str(script)
exec(compile(src.replace(before,after),str(script),'exec'))
