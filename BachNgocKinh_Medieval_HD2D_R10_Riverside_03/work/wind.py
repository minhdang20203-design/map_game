"""Capture movement in the actual WebGL scene at a fixed simulation rate."""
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
    w,h,fps=1600,900,30
    send('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
    orig=(ROOT/'index.html').read_bytes()
    anchor=b'const [spot,time,custom,hereAt,stamp=1.6]=views[name]'
    assert orig.count(anchor)==1
    frames=b'Object.assign(views,'+json.dumps(shots_extra).encode()+b');views[name][4]=window.meadowTime;'+anchor
    with tempfile.TemporaryDirectory(dir=ROOT/'work') as d:
        tmphtml=Path(d)/'index.html'
        tmphtml.write_bytes(orig.replace(anchor,frames).replace(b"canvas.toDataURL('image/png')",b"canvas.toDataURL('image/jpeg',.98)"))
        page=tmphtml.as_uri()
        print(visit('?test'),flush=True)
        target=out/'Gio_tren_tan_la.mp4'
        with subprocess.Popen(['ffmpeg','-loglevel','error','-hide_banner','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',str(fps),'-i','pipe:0','-an','-vcodec','libx264','-crf','15','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',str(target)],stdin=subprocess.PIPE) as writer:
            for i,key in enumerate(['trees','walk','day2']):
                seen=set()
                for frame in range(fps*4):
                    stamp=1.2+4*i+frame/fps
                    shot=base64.b64decode(js(f"window.meadowTime={stamp};return (await r9Ready).capture('{key}',{w},{h})"))
                    assert shot[:2]==b'\xff\xd8'
                    seen.add(hashlib.sha256(shot).digest())
                    if frame==60:(ROOT/'work'/('wind_'+key+'.jpg')).write_bytes(shot)
                    writer.stdin.write(shot)
                print(key,len(seen),'distinct frames',flush=True)
                assert len(seen)==120
            writer.stdin.close()
            assert writer.wait()==0
        assert not any(events.values()),events
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=duration,nb_frames,width,height,r_frame_rate,codec_name','-of','json',str(target)]))['streams'][0]
        assert int(probe['nb_frames'])==360 and float(probe['duration'])==12 and probe['width']==w
        (out/'wind.json').write_text(json.dumps(dict(probe,build=hashlib.sha256(orig).hexdigest(),**events),indent=1),encoding='utf8')
        send('Page.navigate',url='about:blank')
exec(compile(client[client.index('with tempfile.TemporaryDirectory(prefix='):],str(script),'exec'))
