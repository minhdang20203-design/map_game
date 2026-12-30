"""Validate all M01/R10.2 comparisons using the project's Chrome test client."""
from pathlib import Path
script=Path(__file__).resolve().parents[1]/'scripts/proof.py'
client=script.read_text(encoding='utf8')
__file__=str(script)
exec(compile(client[:client.index('with tempfile.TemporaryDirectory(prefix=')],str(script),'exec'))
def run():
    for domain in ['Page','Runtime','Log','Network']:send(domain+'.enable')
    def resize(w,h):
        send('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
    resize(1440,1000)
    send('Page.navigate',url=(out/'Doi_chieu_M01.html').as_uri())
    for i in range(200):
        if js("return document.readyState==='complete' && !!document.querySelector('figure')"):break
        time.sleep(.05)
    checks=js("""
      const refs=[...document.querySelectorAll('img')]
      await Promise.all(refs.map(img=>img.decode()))
      return refs.map(img=>[img.naturalWidth,img.naturalHeight])
    """)
    assert len(checks)==8 and all(min(i)>=700 for i in checks)
    for w,h,kind in [(1440,1000,'desktop'),(400,875,'mobile')]:
        resize(w,h)
        assert js('return document.documentElement.scrollWidth<=innerWidth')
        (ROOT/'work'/('references_'+kind+'.jpg')).write_bytes(base64.b64decode(send('Page.captureScreenshot',format='jpeg',quality=92)['data']))
    assert not any(events.values())
    print(checks)
exec(compile(client[client.index('with tempfile.TemporaryDirectory(prefix='):],str(script),'exec'))
