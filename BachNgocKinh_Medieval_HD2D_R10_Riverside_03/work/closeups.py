"""Supplemental paired camera poses. Add view definitions to temporary copies
of both builds. No changes to render paths, shaders, tests or game files."""
from pathlib import Path
script=Path(__file__).resolve().parents[1]/'scripts/proof.py'
client=script.read_text(encoding='utf8')
__file__=str(script)
exec(compile(client[:client.index('with tempfile.TemporaryDirectory(prefix=')],str(script),'exec'))
shots_extra={
    'oak':[3,0,dict(aim=[-17.96,6.75,-3.72],distance=11.5,pitch=.57,yaw=.39),None,1.6],
    'walk':[7,0,dict(aim=[9.86,.58,8.16],distance=9.74,pitch=.865,yaw=.63),None,1.2],
    'bank':[7,0,dict(aim=[6.91,.97,8.48],distance=8.7,pitch=.68,yaw=-.27),None,1.2],
    'verge':[3,0,dict(aim=[-16.92,4.34,-11.15],distance=9.6,pitch=.80,yaw=.62),None,1.4],
    'green':[7,0,dict(aim=[7.6,1.36,8.55],distance=15.4,pitch=.67,yaw=-.11),None,1.76],
}
def run():
    global page
    for domain in ['Page','Runtime','Log','Network']:send(domain+'.enable')
    send('Emulation.setDeviceMetricsOverride',width=1920,height=1080,deviceScaleFactor=1,mobile=False)
    meta=dict(cameras=shots_extra,sha256={})
    for prefix,folder in [('before',ROOT.parent/'BachNgocKinh_Medieval_HD2D_R10_Riverside_02'),('',ROOT)]:
        orig=(folder/'index.html').read_bytes()
        meta['sha256'][folder.name]=hashlib.sha256(orig).hexdigest()
        anchor=b'const [spot,time,custom,hereAt,stamp=1.6]=views[name]'
        assert orig.count(anchor)==1
        with tempfile.TemporaryDirectory(dir=ROOT/'work') as d:
            tmphtml=Path(d)/'index.html'
            tmphtml.write_bytes(orig.replace(anchor,b'Object.assign(views,'+json.dumps(shots_extra).encode()+b');'+anchor))
            page=tmphtml.as_uri()
            dest=out/prefix
            dest.mkdir(exist_ok=True)
            print(visit('?test'),flush=True)
            for key in shots_extra:
                data=base64.b64decode(js(f"return (await r9Ready).capture('{key}',1920,1080)"))
                assert data[:8]==b'\x89PNG\r\n\x1a\n'
                (dest/('view_'+key+'.png')).write_bytes(data)
            send('Page.navigate',url='about:blank')
    assert not any(events.values()),events
    (out/'macro.json').write_text(json.dumps(dict(meta,**events),indent=1),encoding='utf8')
exec(compile(client[client.index('with tempfile.TemporaryDirectory(prefix='):],str(script),'exec'))
