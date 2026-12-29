"""Keep the original gallery test entry point and use the shared Chrome driver."""
from pathlib import Path
import subprocess,sys
if __name__=='__main__':
    subprocess.run([sys.executable,str(Path(__file__).with_name('proof.py')),'gallery'],check=True)
