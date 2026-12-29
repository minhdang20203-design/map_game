# R9 sprite packing, same pixels per metre and boot line as the approved smith.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$art=Join-Path (Split-Path -Parent $PSScriptRoot) 'assets/residents'
$atlas=New-Object Drawing.Bitmap(1280,1152,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g=[Drawing.Graphics]::FromImage($atlas)
$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
function Write-ResidentFrames($name,$centres,$soles,$scales,$start,$cols=3) {
    $sheet=[Drawing.Bitmap]::FromFile((Join-Path $art ($name+'_source.png')))
    try {
        $cw=[int][math]::Floor($sheet.Width/$cols)
        $ch=[int][math]::Floor($sheet.Height/($centres.Count/$cols))
        for($j=0;$j -lt $centres.Count;$j++){
            $cell=$start+$j
            $row=[int][math]::Floor($j/$cols)
            $dx=128*($cell%10)
            $dy=128*[math]::Floor($cell/10)
            $sx=$cw*($j%$cols)
            $sy=$ch*$row
            $scale=$scales[$row]
            $left=[int][Math]::Round($dx+64-($centres[$j]-$sx)*$scale)
            $top=[int][Math]::Round($dy+117-($soles[$row]-$sy)*$scale)
            $dest=[Drawing.Rectangle]::new($left,$top,[int]($cw*$scale),[int]($ch*$scale))
            $g.SetClip([Drawing.Rectangle]::new($dx,$dy,128,128))
            $g.DrawImage($sheet,$dest,$sx,$sy,$cw,$ch,[Drawing.GraphicsUnit]::Pixel)
            $g.ResetClip()
        }
    } finally { $sheet.Dispose() }
}
try{
    Write-ResidentFrames Bakery @(207,551,904,194,544,904,196,550,904,195,549,903) @(345,707,1070,1433) @(.288,.288,.285,.285) 6
    Write-ResidentFrames Garden @(196,566,925,194,556,916,210,566,879,210,562,918) @(329,692,1050,1413) @(.307,.307,.303,.303) 18
    Write-ResidentFrames Pier @(196,550,890,206,552,909,185,512,866,188,547,887) @(332,692,1057,1419) @(.29,.29,.272,.272) 30
    Write-ResidentFrames Guard @(194,550,904,192,550,909,192,550,916,195,551,914) @(328,690,1052,1414) @(.311,.311,.311,.311) 42
    Write-ResidentFrames Animals @(144,421,698,975,142,413,690,974,148,420,694,965,144,421,691,967,143,422,700,980) @(260,530,798,1061,1328) @(.165,.216,.16,.12,.183) 54 4
    Write-ResidentFrames Evening @(151,493,834,151,493,834,169,510,851) @(502,1014,1393) @(.2,.2,.108) 74
    $g.Dispose()
    $smith=[Drawing.Bitmap]::FromFile((Join-Path $art 'Smith_approved.png'))
    for($j=0;$j -lt 6;$j++){
        $sx=128*($j%3)
        $sy=128*[math]::Floor($j/3)
        for($y=0;$y -lt 128;$y++){ for($x=0;$x -lt 128;$x++){
            $atlas.SetPixel(128*$j+$x,$y,$smith.GetPixel($sx+$x,$sy+$y))
        }}
    }
    $smith.Dispose()
    $atlas.Save((Join-Path $art 'S_Residents.png'),[Drawing.Imaging.ImageFormat]::Png)
} finally { $g.Dispose(); $atlas.Dispose() }
