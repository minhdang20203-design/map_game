# Pack six square animation cells. Keep one uniform scale and align both boot soles.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$art=Join-Path (Split-Path -Parent $PSScriptRoot) 'assets/residents'
$sheet=[Drawing.Bitmap]::FromFile((Join-Path $art 'Smith_source.png'))
if($sheet.Width -ne 1536 -or $sheet.Height -ne 1024){ throw 'Expected 3 by 2 source cells of 512 px' }
$atlas=New-Object Drawing.Bitmap(384,256,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g=[Drawing.Graphics]::FromImage($atlas)
try{
  $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
  $g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
  $centers=280,775,1321,317,775,1290
  $cell=112
  for($j=0;$j -lt 6;$j++){
    $x=128*($j%3)
    $y=128*[Math]::Floor($j/3)
    $sx=512*($j%3)
    $sy=512*[Math]::Floor($j/3)
    $left=[int][Math]::Round($x+64-($centers[$j]-$sx)*$cell/512)
    $dest=[Drawing.Rectangle]::new($left,$y+12,$cell,$cell)
    $g.SetClip([Drawing.Rectangle]::new($x,$y,128,128))
    $g.DrawImage($sheet,$dest,[int]$sx,[int]$sy,512,512,[Drawing.GraphicsUnit]::Pixel)
    $g.ResetClip()
  }
  $atlas.Save((Join-Path $art 'Smith_approved.png'),[Drawing.Imaging.ImageFormat]::Png)
} finally {
  $g.Dispose()
  $atlas.Dispose()
  $sheet.Dispose()
}
