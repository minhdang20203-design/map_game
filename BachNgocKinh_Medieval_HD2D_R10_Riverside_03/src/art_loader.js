// Decode every packaged PNG before any geometry or material is created.
async function preloadEnvArt(data) {
  const expectedCount = Object.keys(artSizes).length
  const items = await Promise.all(Object.entries(data).map(async ([key, url]) => {
    const img = new Image()
    img.dataset.art = key
    img.src = url
    try { await img.decode() } catch { throw new Error('PNG ' + key) }
    const [w, h] = artSizes[key]
    if (!img.complete || !img.naturalWidth || img.naturalWidth !== w || img.naturalHeight !== h)
      throw new Error('Kích thước PNG sai – ' + key)
    return [key, img]
  }))
  if (items.length !== expectedCount) throw new Error('Thiếu ảnh môi trường')
  return Object.freeze(Object.fromEntries(items))
}

function showLoadFailure(err) {
  const wait = document.getElementById('wait')
  wait.style.opacity = '1'
  wait.style.display = 'grid'
  document.getElementById('status').textContent = 'Không thể mở Cổ Thành – ' + err.message
  console.error(err)
  throw err
}

function artTex(img, {repeat = img.dataset.art?.startsWith('T_'), mips = true,
                      tint = 0xffffff, brightness = 1} = {}) {
  const T = THREE, key = img.dataset.art
  if (!key || !img.naturalWidth) throw new Error('Ảnh chưa sẵn sàng')
  let source = img
  if (brightness !== 1 || tint !== 0xffffff) {
    source = document.createElement('canvas')
    source.width = img.naturalWidth
    source.height = img.naturalHeight
    const ctx = source.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(img, 0, 0)
    const pixels = ctx.getImageData(0, 0, source.width, source.height)
    const factors = [16, 8, 0].map(s => ((tint >>> s) & 255) / 255 * brightness)
    for (let i = 0; i < pixels.data.length; i += 4)
      for (let j = 0; j < 3; j++) pixels.data[i + j] = Math.min(255, Math.round(pixels.data[i + j] * factors[j]))
    ctx.putImageData(pixels, 0, 0)
  }
  const map = new T.Texture(source)
  map.name = key
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.NearestFilter
  map.minFilter = mips ? T.NearestMipmapLinearFilter : T.NearestFilter
  map.generateMipmaps = mips
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}
