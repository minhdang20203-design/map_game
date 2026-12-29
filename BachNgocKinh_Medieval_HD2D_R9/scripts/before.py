"""Capture additional comparison cameras in a disposable R7.5 copy."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil, subprocess, sys

project=Path(__file__).resolve().parents[1]
old=project.with_name("BachNgocKinh_Medieval_HD2D_R7_5")
names="west east pine south forecourt".split()
with TemporaryDirectory(prefix='bnk-camera-') as tmp:
    root=Path(tmp)
    for folder in ['src','assets','vendor','scripts']:
        shutil.copytree(old/folder,root/folder)
    for script in ('capture.js','proof.py'):
        path=root/'scripts'/script
        code=path.read_text(encoding='utf8')
        current=(project/'scripts'/script).read_text(encoding='utf8')
        if script=='capture.js':
            code=current[:current.index('function reportTown(')]+code[code.index('function reportTown('):]
        else:
            code=code.replace('jobs=sys.argv','shots += '+repr(names)+'\njobs=sys.argv')
        path.write_text(code,encoding='utf8')
    for cmd in [['scripts/build.py'],['scripts/proof.py',*names]]:
        subprocess.run([sys.executable,*cmd],check=True,cwd=root)
    for name in names:
        shutil.copy2(root/'proof'/('view_'+name+'.png'),project/'proof/r75')
    shutil.copy2(root/'proof'/'preview.json',project/'proof/r75')
