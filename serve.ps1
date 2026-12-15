# Minimal static file server for local preview of the LAYRBENCH site.
# Usage:  powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 4173]
param([int]$Port = 4173)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "LAYRBENCH preview running at http://localhost:$Port/  (Ctrl+C to stop)"

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8';
  '.js' = 'application/javascript; charset=utf-8'; '.svg' = 'image/svg+xml';
  '.json' = 'application/json'; '.png' = 'image/png'; '.ico' = 'image/x-icon';
  '.txt' = 'text/plain; charset=utf-8'; '.webmanifest' = 'application/manifest+json'
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    try {
      $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $path))
      $isHead = $ctx.Request.HttpMethod -eq 'HEAD'
      if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
        $ext = [IO.Path]::GetExtension($file).ToLower()
        $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
        $res.Headers.Add('Cache-Control', 'no-cache')
        $bytes = [IO.File]::ReadAllBytes($file)
        if ($isHead) { $res.ContentLength64 = $bytes.Length }
        else { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else {
        $res.StatusCode = 404
        if (-not $isHead) {
          $msg = [Text.Encoding]::UTF8.GetBytes('Not found')
          $res.OutputStream.Write($msg, 0, $msg.Length)
        }
      }
    } catch {
      Write-Host "Request error: $($_.Exception.Message)"
    } finally {
      try { $res.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
}
