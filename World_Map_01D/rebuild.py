"""Build from the project's own sources. Run in a working copy, with Python 3.13."""
import argparse, os, sys, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
def run(script,*args):
    print(f'\n>> {script}', *args, flush=True)
    subprocess.run([sys.executable,'-B','-X','utf8',str(ROOT/'source'/script),*args],
                   check=True, cwd=ROOT,
                   env={**os.environ,'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'})

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true',help='Check existing data and stored Chrome report without rebuilding.')
    parser.add_argument('--no-browser',action='store_true',help='Rebuild and verify tiles using the existing browser report. No new screenshots.')
    parser.add_argument('--package', action='store_true',help='Also zip the fully tested build to dist/.')
    args=parser.parse_args()
    if args.package and (args.check or args.no_browser):
        parser.error('--package requires a full build with Chrome.')
    if args.check:
        run('check.py','--read-only')
        return
    for script in ['geometry.py','collect.py','audit.py','build.py']:
        run(script)
    if not args.no_browser:
        run('proof.py')
    else:
        print('No new Chrome screenshots or browser test. Using saved proof/chrome.json.')
    run('check.py','--bake')
    run('inventory.py')
    if args.package:
        run('package.py')

if __name__=='__main__':
    main()
