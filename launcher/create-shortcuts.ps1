# بيعمل اختصارين على سطح المكتب: «مكشكش» (الموقع) و«مكشكش - الإدارة» (لوحة التحكم)
# WScript.Shell is ANSI-only (it breaks the Arabic folder name), so the shortcut is created
# with a plain ASCII skeleton and then filled in through Shell.Application, which is Unicode-safe.
$Desktop = [Environment]::GetFolderPath('Desktop')
$Open    = Join-Path $PSScriptRoot 'open.ps1'
$WSH     = New-Object -ComObject WScript.Shell
$Shell   = New-Object -ComObject Shell.Application

$items = @(
  @{ Name = 'مكشكش';           Path = '/';      Icon = 'mokashkash.ico';       Desc = 'موقع مكشكش' },
  @{ Name = 'مكشكش - الإدارة'; Path = '/admin'; Icon = 'mokashkash-admin.ico'; Desc = 'لوحة تحكم مكشكش' }
)
foreach ($it in $items) {
  $tmpName = "mokashkash-tmp-$([guid]::NewGuid().ToString('N')).lnk"
  $tmp = Join-Path $Desktop $tmpName
  $s = $WSH.CreateShortcut($tmp)
  $s.TargetPath  = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
  $s.WindowStyle = 7   # minimized, so no console flashes up
  $s.Save()

  $link = $Shell.NameSpace($Desktop).ParseName($tmpName).GetLink
  $link.Arguments        = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Open`" -Path $($it.Path)"
  $link.WorkingDirectory = $PSScriptRoot
  $link.Description      = $it.Desc
  $link.SetIconLocation((Join-Path $PSScriptRoot $it.Icon), 0)
  $link.Save()

  Move-Item -LiteralPath $tmp -Destination (Join-Path $Desktop "$($it.Name).lnk") -Force
  Write-Output "OK: $($it.Name)"
}
