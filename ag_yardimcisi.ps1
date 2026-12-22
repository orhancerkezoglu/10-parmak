# 10 Parmak - ag yarisi yardimcisi (Windows PowerShell 5.1 ve sonrasi)
# Tarayici baska bilgisayarlardan baglanti kabul edemez; bu kucuk betik onun yerine dinler.
#  - Normalde yalnizca bu bilgisayarin kendisine (127.0.0.1) aciktir ve her istekte gizli anahtar ister.
#  - Kullanici "Yaris kur" dediginde yerel aga acilir; internet adreslerinden gelen baglantilari reddeder.
#  - Program penceresi kapaninca kendiliginden sonlanir.
# Bu dosyada yalnizca ASCII karakter kullanin (PowerShell 5.1 BOM'suz UTF-8 okuyamaz).
param([int]$Port, [string]$Anahtar, [int]$AgPort = 47810)
$ErrorActionPreference = 'Stop'
# Turkce Windows'ta I/i harfleri buyuk-kucuk harf duyarsiz karsilastirmalari bozar; -cmatch kullanin.
[Threading.Thread]::CurrentThread.CurrentCulture = [Globalization.CultureInfo]::InvariantCulture
if ($Anahtar -cnotmatch '^[0-9a-zA-Z]{8,64}$') { exit 1 }

$RULE = '10 Parmak ag yarisi'
$MAXP = 4            # en cok oyuncu
$MAXBODY = 16384     # istek govdesi siniri (bayt)
$ascii = [Text.Encoding]::ASCII
$clock = [Diagnostics.Stopwatch]::StartNew()
function Now { $clock.ElapsedMilliseconds }

$local = $null
foreach ($p in $Port, ($Port + 1), ($Port + 2)) {   # kapi doluysa sonrakini dene; sayfa da ucunu dener
  try { $local = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback), $p; $local.Start(); break } catch { $local = $null }
}
if (-not $local) { exit 2 }

$lan = $null         # yaris kuruluyken yerel ag dinleyicisi
$room = $null        # @{ name; meta; players = [ordered]@{ id = @{ key; data; seen } } }
$conns = New-Object Collections.ArrayList
$scan = $null
$lastPing = Now; $gotPing = $false; $lastWork = 0

function Is-Private([Net.IPAddress]$ip) {
  $b = $ip.GetAddressBytes()
  if ($b.Length -ne 4) { return $false }
  ($b[0] -eq 127) -or ($b[0] -eq 10) -or ($b[0] -eq 192 -and $b[1] -eq 168) -or ($b[0] -eq 172 -and $b[1] -ge 16 -and $b[1] -le 31) -or
  ($b[0] -eq 169 -and $b[1] -eq 254) -or ($b[0] -eq 100 -and $b[1] -ge 64 -and $b[1] -le 127)
}
# Bu bilgisayarin yerel ag adresleri; ag gecidi olan (asil ag) once
function Get-Lan {
  $list = @()
  foreach ($nic in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
    if ($nic.OperationalStatus -ne 'Up' -or $nic.NetworkInterfaceType -eq 'Loopback') { continue }
    $prop = $nic.GetIPProperties(); $gw = 1
    foreach ($g in $prop.GatewayAddresses) { if ($g.Address.AddressFamily -eq 'InterNetwork') { $gw = 0 } }
    foreach ($a in $prop.UnicastAddresses) {
      if ($a.Address.AddressFamily -eq 'InterNetwork' -and (Is-Private $a.Address) -and $a.Address.ToString() -notlike '169.254.*') {
        $b = $a.Address.GetAddressBytes()
        if ($b[0] -eq 100 -or $b[0] -eq 169 -or $b[0] -eq 127) { $gw = 2 }
        $list += New-Object PSObject -Property @{ ip = $a.Address.ToString(); order = $gw }
      }
    }
  }
  @($list | Sort-Object order | ForEach-Object { $_.ip })
}

function Send-Reply($c, [int]$code, [string]$body) {
  $b = $ascii.GetBytes($body)
  $h = "HTTP/1.1 $code X`r`nContent-Type: text/plain`r`nContent-Length: $($b.Length)`r`nAccess-Control-Allow-Origin: *`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  try {
    $hb = $ascii.GetBytes($h); $all = New-Object byte[] ($hb.Length + $b.Length)
    [Array]::Copy($hb, 0, $all, 0, $hb.Length); [Array]::Copy($b, 0, $all, $hb.Length, $b.Length)
    $c.s.Write($all, 0, $all.Length); $c.s.Flush(); $c.t.Client.Shutdown('Send')
  } catch { }
  $c.done = Now   # karsi taraf okuyabilsin diye biraz sonra kapatilir
}

# Istek govdesi: satir satir "ad=deger". Degerler yalnizca harf, rakam, - ve _ (base64url) olabilir.
function Read-Form([string]$body) {
  $f = @{}
  foreach ($line in $body -split "`n") { if ($line -cmatch '^([a-z]{1,8})=([A-Za-z0-9_-]{0,12000})\r?$') { $f[$Matches[1]] = $Matches[2] } }
  $f
}
function Remove-Gone {
  if (-not $room) { return }
  foreach ($id in @($room.players.Keys)) { if ((Now) - $room.players[$id].seen -gt 9000) { $room.players.Remove($id) } }
}
function Room-Text {
  $sb = New-Object Text.StringBuilder
  [void]$sb.Append("ok=1`nnow=$(Now)`nmeta=$($room.meta)`n")
  foreach ($id in $room.players.Keys) { [void]$sb.Append("p=$id.$($room.players[$id].data)`n") }
  $sb.ToString()
}
# Oyuncunun durumunu yazar, odanin tamamini dondurur
function Do-Sync($f, [bool]$own) {
  if (-not $room) { return 'err=yok' }
  $id = $f['id']; $key = $f['key']; $data = $f['d']
  if ($id -cnotmatch '^[a-z0-9]{6,16}$' -or $key -cnotmatch '^[a-z0-9]{8,32}$' -or "$data".Length -gt 1200) { return 'err=istek' }
  Remove-Gone
  $pl = $room.players[$id]
  if ($pl) { if ($pl.key -cne $key) { return 'err=istek' } }
  elseif ($f['bye']) { return 'ok=1' }
  elseif ($room.players.Count -ge $MAXP) { return 'err=dolu' }
  elseif (-not $own -and $room.closed) { return 'err=basladi' }
  else { $pl = @{ key = $key }; $room.players[$id] = $pl }
  if ($f['bye']) { $room.players.Remove($id); return 'ok=1' }
  $pl.data = $data; $pl.seen = Now
  Room-Text
}

# Windows guvenlik duvari tumuyle kapaliysa (ornegin baska bir guvenlik programi varsa) izin istemeye gerek yok
function Firewall-Off {
  try {
    $k = 'HKLM:\SYSTEM\CurrentControlSet\Services\SharedAccess\Parameters\FirewallPolicy'
    foreach ($p in 'StandardProfile', 'PublicProfile', 'DomainProfile') { if ((Get-ItemProperty "$k\$p" -Name EnableFirewall).EnableFirewall -ne 0) { return $false } }
    $true
  } catch { $false }
}
function Start-Lan {
  if ($script:lan) { return $true }
  # Kural yoksa Windows'un yonetici izniyle yalnizca bu kapi ve yalnizca yerel ag icin eklenir.
  try {
    $need = -not (Firewall-Off)
    if ($need) { & netsh advfirewall firewall show rule name="$RULE" *> $null; $need = $LASTEXITCODE -ne 0 }
    if ($need) {
      Start-Process netsh -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList "advfirewall firewall add rule name=`"$RULE`" dir=in action=allow protocol=TCP localport=$AgPort remoteip=localsubnet profile=any"
    }
  } catch { }   # izin verilmezse Windows kendi guvenlik duvari penceresini gosterir
  try { $l = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Any), $AgPort; $l.Start(); $script:lan = $l; $true } catch { $false }
}
function Stop-Lan {
  if ($script:lan) { try { $script:lan.Stop() } catch { } }
  $script:lan = $null; $script:room = $null
}

# Yerel agdaki acik yarislari arar: her adrese ayni anda baglanmayi dener
function Start-Scan {
  Stop-Scan
  $own = @(Get-Lan); $targets = New-Object Collections.ArrayList
  if (-not $script:lan) { [void]$targets.Add('127.0.0.1') }   # ayni bilgisayarda ikinci pencere
  foreach ($ip in ($own | Select-Object -First 3)) {
    if ($ip -like '100.*' -or $ip -like '169.254.*') { continue }
    $base = $ip.Substring(0, $ip.LastIndexOf('.') + 1)
    foreach ($n in 1..254) { $t = "$base$n"; if ($own -notcontains $t -and -not $targets.Contains($t)) { [void]$targets.Add($t) } }
  }
  $script:scan = @{ queue = $targets; items = (New-Object Collections.ArrayList); found = (New-Object Collections.ArrayList) }
}
function Stop-Scan { if ($script:scan) { foreach ($i in $script:scan.items) { try { $i.t.Close() } catch { } } }; $script:scan = $null }
function Step-Scan {
  $s = $script:scan
  while ($s.queue.Count -gt 0 -and $s.items.Count -lt 90) {
    $ip = $s.queue[0]; $s.queue.RemoveAt(0)
    try { $t = New-Object Net.Sockets.TcpClient; $a = $t.BeginConnect($ip, $AgPort, $null, $null); [void]$s.items.Add(@{ ip = $ip; t = $t; a = $a; at = (Now); sent = $false; buf = '' }) } catch { }
  }
  foreach ($i in @($s.items)) {
    $end = $false; $old = (Now) - $i.at
    try {
      if (-not $i.sent) {
        if ($i.a.IsCompleted) {
          $i.t.EndConnect($i.a); $i.at = Now; $i.sent = $true
          $q = $ascii.GetBytes("GET /oda HTTP/1.1`r`nHost: x`r`n`r`n"); $i.t.GetStream().Write($q, 0, $q.Length)
        } elseif ($old -gt 900) { $end = $true }
      } else {
        while ($i.t.Available -gt 0 -and $i.buf.Length -lt 4000) { $b = New-Object byte[] 2048; $n = $i.t.GetStream().Read($b, 0, 2048); $i.buf += $ascii.GetString($b, 0, $n) }
        if ($i.buf -cmatch "(?m)^oda=([A-Za-z0-9_-]{1,200})\.([0-9])\.([01])`$") { [void]$s.found.Add("r=$($i.ip).$($Matches[1]).$($Matches[2]).$($Matches[3])"); $end = $true }
        elseif ($old -gt 1500) { $end = $true }
      }
    } catch { $end = $true }
    if ($end) { try { $i.t.Close() } catch { }; $s.items.Remove($i) }
  }
}

# Katilan oyuncunun istegini yarisi kuran bilgisayara iletir
function Forward([string]$ip, [string]$body) {
  $t = New-Object Net.Sockets.TcpClient
  try {
    $a = $t.BeginConnect($ip, $AgPort, $null, $null)
    if (-not $a.AsyncWaitHandle.WaitOne(1500)) { return 'err=ulasilamadi' }
    $t.EndConnect($a); $t.NoDelay = $true; $s = $t.GetStream(); $s.ReadTimeout = 1500; $s.WriteTimeout = 1500
    $q = $ascii.GetBytes("POST /esitle HTTP/1.1`r`nHost: x`r`nContent-Length: $($body.Length)`r`n`r`n$body"); $s.Write($q, 0, $q.Length)
    $m = New-Object IO.MemoryStream; $b = New-Object byte[] 8192
    while (($n = $s.Read($b, 0, 8192)) -gt 0) { $m.Write($b, 0, $n); if ($m.Length -gt 60000) { return 'err=ulasilamadi' } }
    $r = $ascii.GetString($m.ToArray()); $k = $r.IndexOf("`r`n`r`n")
    if ($k -lt 0) { return 'err=ulasilamadi' }
    $r.Substring($k + 4)
  } catch { 'err=ulasilamadi' } finally { $t.Close() }
}

function Handle($c, [string]$path, [string]$body) {
  if ($c.lan) {   # baska bilgisayardan: yalnizca oda bilgisi ve esitleme
    if (-not $room) { Send-Reply $c 404 'err=yok'; return }
    if ($path -eq '/oda') { Remove-Gone; Send-Reply $c 200 "oda=$($room.name).$($room.players.Count).$([int][bool]$room.closed)"; return }
    if ($path -eq '/esitle') { Send-Reply $c 200 (Do-Sync (Read-Form $body) $false); return }
    Send-Reply $c 404 ''; return
  }
  if ($path -cnotmatch '^/([a-z]+)\?k=([0-9a-zA-Z]+)$' -or $Matches[2] -cne $Anahtar) { Send-Reply $c 403 ''; return }
  $what = $Matches[1]; $f = Read-Form $body
  $script:lastPing = Now; $script:gotPing = $true
  switch ($what) {
    'selam' { Send-Reply $c 200 "ok=1`nagport=$AgPort" }
    'kur' {
      if ("$($f['ad'])" -cnotmatch '^[A-Za-z0-9_-]{1,200}$') { Send-Reply $c 200 'err=istek'; break }
      if (-not (Start-Lan)) { Send-Reply $c 200 'err=kapi'; break }
      Stop-Scan
      $script:room = @{ name = $f['ad']; meta = ''; closed = $false; players = [ordered]@{} }
      $script:lastPing = Now
      Send-Reply $c 200 ("ok=1`n" + ((@(Get-Lan) | ForEach-Object { "ip=$_" }) -join "`n"))
    }
    'kapat' { Stop-Lan; Send-Reply $c 200 'ok=1' }
    'ara' { Start-Scan; Send-Reply $c 200 'ok=1' }
    'bulunan' {
      if (-not $scan) { Send-Reply $c 200 'bitti=1'; break }
      Send-Reply $c 200 ("bitti=$([int]($scan.queue.Count + $scan.items.Count -eq 0))`n" + ($scan.found -join "`n"))
    }
    'esitle' {
      if ($f['ip']) {
        $ip = $f['ip'] -replace '-', '.'; $o = $null
        if ($ip -cnotmatch '^\d{1,3}(\.\d{1,3}){3}$' -or -not [Net.IPAddress]::TryParse($ip, [ref]$o) -or -not (Is-Private $o)) { Send-Reply $c 200 'err=adres'; break }
        Send-Reply $c 200 (Forward $ip "id=$($f['id'])`nkey=$($f['key'])`nd=$($f['d'])`nbye=$($f['bye'])`n")
      } else {
        if ($room -and $f.ContainsKey('meta')) { $room.meta = $f['meta']; $room.closed = $f['kilit'] -eq '1' }
        Send-Reply $c 200 (Do-Sync $f $true)
      }
    }
    default { Send-Reply $c 404 '' }
  }
}

function Step-Conn($c) {
  $age = (Now) - $c.at
  if ($c.done) { if ((Now) - $c.done -gt 300 -or $c.t.Client.Poll(0, 'SelectRead')) { $c.t.Close(); $conns.Remove($c) }; return }
  try {
    while ($c.t.Available -gt 0) {
      $b = New-Object byte[] 8192; $n = $c.s.Read($b, 0, 8192); $c.buf += $ascii.GetString($b, 0, $n)
      if ($c.buf.Length -gt $MAXBODY + 4096) { throw 'uzun' }
    }
    $k = $c.buf.IndexOf("`r`n`r`n")
    if ($k -ge 0) {
      $head = $c.buf.Substring(0, $k); $len = 0
      if ($head -match '(?im)^content-length:\s*(\d{1,6})\s*$') { $len = [int]$Matches[1] }
      if ($len -gt $MAXBODY) { throw 'uzun' }
      if ($c.buf.Length -ge $k + 4 + $len) {
        $script:lastWork = Now
        # Baska bir internet sitesinin sayfasi bu kapiya ulasamasin (programin sayfasi 'null' gonderir)
        if (-not $c.lan -and $head -match '(?im)^origin:\s*(\S+)' -and $Matches[1] -ne 'null' -and $Matches[1] -notlike 'file:*') { Send-Reply $c 403 ''; return }
        if ($head -cmatch '^(GET|POST) (\S{1,200}) HTTP') { $path = $Matches[2]; Handle $c $path $c.buf.Substring($k + 4, $len) } else { Send-Reply $c 400 '' }
        return
      }
    }
    if ($age -gt 5000) { throw 'gec' }   # tarayicinin bos bekleyen baglantilari
  } catch { try { $c.t.Close() } catch { }; $conns.Remove($c) }
}

$tick = Now
try {
  while ($true) {
    foreach ($l in @($local, $lan)) {
      while ($l -and $l.Pending() -and $conns.Count -lt 60) {
        $t = $l.AcceptTcpClient(); $isLan = -not [object]::ReferenceEquals($l, $local)
        if ($isLan -and -not (Is-Private $t.Client.RemoteEndPoint.Address)) { $t.Close(); continue }
        $t.NoDelay = $true; $t.SendTimeout = 1500; $s = $t.GetStream()
        [void]$conns.Add(@{ t = $t; s = $s; at = (Now); buf = ''; lan = $isLan; done = 0 })
      }
    }
    foreach ($c in @($conns)) { Step-Conn $c }
    if ($scan) { Step-Scan }
    # Sayfa 20 saniyede bir selam verir (arka planda tarayici bunu dakikada bire dusurebilir).
    # Bilgisayar uykuya girip cikarsa gecen sure sayilmaz.
    $n = Now; if ($n - $tick -gt 5000) { $lastPing += $n - $tick }; $tick = $n
    $idle = $n - $lastPing
    if ($idle -gt $(if ($gotPing) { 200000 } else { 120000 })) { break }
    if ($room -and $idle -gt 20000) { Stop-Lan }   # yarisi kuran pencere kapanmis: aga kapan
    if ($conns.Count -gt 0 -or $scan) { Start-Sleep -Milliseconds 5 }
    elseif ((Now) - $lastWork -lt 3000 -or $room) { Start-Sleep -Milliseconds 10 }
    else { Start-Sleep -Milliseconds 120 }
  }
} finally { Stop-Scan; Stop-Lan; $local.Stop() }
