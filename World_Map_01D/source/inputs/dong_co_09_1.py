"""River edge geometry only, M03 09.1."""
from pathlib import Path
import numpy as np,json
profile=json.loads(Path(__file__).with_suffix('.json').read_text('utf8'))
def curves(x,y,mode):
 return sum(a*trig(u*x+v*y) for (a,u,v),trig in zip(profile[mode]['sinuosity'],[np.sin,np.cos,np.sin]))
