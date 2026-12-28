param([string]$RunFolder='library')
$ErrorActionPreference = 'Stop'
$root=Split-Path -Parent $PSScriptRoot
$folder=Join-Path $root "qa\$RunFolder"
function Read-Report([string]$File) { return Get-Content -Raw -LiteralPath $File -Encoding UTF8|ConvertFrom-Json }
function Confirm-Condition([bool]$State,[string]$Issue){if(-not $State){throw $Issue}}
$check=Read-Report (Join-Path $folder 'check.json')
$pack=Read-Report (Join-Path $folder 'pack.json')
$zip=Join-Path $folder 'quiz.zip'
$hash=(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
Confirm-Condition ($check.ok -and $pack.ok -and -not $check.errors -and -not $pack.errors) '静态检查未通过'
Confirm-Condition ($check.container.status -eq 'passed' -and $check.container.ready_7001 -and $check.api_compatibility.runtime.status -eq 'passed') '模拟宿主未通过'
$zipBytes=(Get-Item -LiteralPath $zip).Length
Confirm-Condition ($hash -eq $pack.sha256 -and $pack.package.zip_bytes -eq $zipBytes -and $check.package.zip_bytes -eq $zipBytes) 'ZIP 与打包记录不一致'
$probe=Read-Report (Join-Path $folder 'audio-probe.json')
Confirm-Condition ($probe.sha256 -eq $hash -and $probe.count -eq 159 -and $probe.tracks.Count -eq 159) '音频复核与交付包不一致'
foreach($duration in '2','4','6'){Confirm-Condition ($probe.durations.$duration -eq 53) "时长分布异常 $duration"}
$tested=Get-Content -LiteralPath (Join-Path $folder 'unit-results.txt') -Raw
Confirm-Condition ($tested -match 'pass (\d+)' -and [int]$Matches[1] -ge 32 -and $tested -match 'fail 0') '单测未通过'
Confirm-Condition ($check.language_compatibility.status -eq 'passed') '语言检查未通过'
$z=[IO.Compression.ZipFile]::OpenRead($zip)
try {
  $contents=$z.Entries.FullName
  foreach($name in @('game.js','game.json','project.config.json','detail/game.js','assets/logo.png','assets/albums.jpg','assets/paper.jpg','assets/cd.png','assets/sleeve.jpg','assets/love.jpg','fonts/Bunnies.ttf')){
    Confirm-Condition ($contents -contains $name) "缺少 $name"
  }
  $mp3=@($z.Entries|Where-Object {$_.FullName -like '*.mp3'})
  Confirm-Condition ($mp3.Count -eq 159) '片段数量错误'
  foreach($artFile in @('assets/albums.jpg','assets/sleeve.jpg','assets/cd.png','assets/logo.png','assets/paper.jpg','assets/love.jpg','fonts/Bunnies.ttf')){
    $stream=$z.GetEntry($artFile).Open()
    try{ $zHash=(Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
    Confirm-Condition ($zHash -eq (Get-FileHash -LiteralPath (Join-Path $root ('mobile/'+$artFile))).Hash) "视觉资源不一致 $artFile"
  }
  $catalog=Read-Report (Join-Path $root 'qa\clips.json')
  Confirm-Condition ($catalog.Count -eq 159 -and @($catalog.sha256 |Sort-Object -Unique).Count -eq 159) '片段重复或不完整'
  foreach($clip in $catalog){
    $zipFile=$z.GetEntry('assets/clips/'+$clip.file)
    Confirm-Condition ($null -ne $zipFile -and $zipFile.Length -eq $clip.bytes) "缺少 $($clip.file)"
    $stream=$zipFile.Open()
    try{ $ah=(Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
    $inputHash=(Get-FileHash -LiteralPath (Join-Path $root ('mobile/assets/clips/'+$clip.file))).Hash
    Confirm-Condition ($ah -eq $inputHash -and $ah -eq $clip.sha256) "音频内容不一致 $($clip.file)"
  }
  Confirm-Condition (-not ($contents|Where-Object {$_ -match '\.(ogg|wav|webp|woff2|ps1|py|zip)$|^qa/|^tools/|^release/|state\.json$'})) 'ZIP 内容检查未通过'
  Confirm-Condition (-not ($contents|Where-Object {$_ -match '(^|/)\.\.|(^|/)\.|^/|\.(flac|m4a|aac|exe|bat|pem|key)$|(^|/)upload' })) '发现不应随游戏分发的材料'
  $contents|Set-Content -LiteralPath (Join-Path $folder 'zip-files.txt') -Encoding utf8NoBOM
} finally { $z.Dispose() }

$rows=@()
$cases='play','replay','round','review','review-first','review-prev','feed-round','feed-again','sleeves','cold'
foreach($item in $cases) {
  $evidence=Join-Path $folder $item
  $a=Read-Report (Join-Path $evidence 'run.json')
  $stored=Read-Report (Join-Path $evidence 'selftest-report.json')
  $r=$a.report
  $t=$a.selftest
  Confirm-Condition ($a.ok -and $stored.ok -and -not $a.error -and -not $t.error -and -not $r.errors -and -not $a.selftest_blocked) "自检未通过 $item"
  Confirm-Condition ($r.build.source_hash -eq $hash -and $stored.report.build.source_hash -eq $hash) "证据来源不匹配 $item"
  Confirm-Condition ($r.build.language_compatibility.code_sha256 -eq $check.language_compatibility.code_sha256) "代码指纹不匹配 $item"
  Confirm-Condition ($t.startup -eq 'passed' -and $t.stability -eq 'passed' -and $r.screen_painted -and ($r.scene_7001_count -eq 1) -and ($r.scene_7001_mode -eq 'explicit') -and $null -ne $r.first_playable_frame_ms) "首屏失败 $item"
  Confirm-Condition (-not $r.unsupported_api -and -not $r.warnings -and -not $t.webgl_errors) "运行提醒 $item"
  $logs=Get-Content -LiteralPath (Join-Path $evidence 'console.jsonl')
  $problems=$logs | Where-Object {$_ -match '"level":"error"|fallback.to.mouse|鼠标降级|UnhandledPromiseRejection|Uncaught|自动播放，等待'}
  Confirm-Condition (-not $problems) "运行日志异常 $item $problems"
  if($item -ne 'cold'){
    $expected=Read-Report (Join-Path $root "qa\$item.json")
    Confirm-Condition ($t.actions -eq 'passed' -and $t.round_trip -eq 'passed' -and $t.pixel_ratio_runs.Count -eq 2) "缺少双 DPR 或切页 $item"
    foreach($dpi in 1,2){
      $run=$t.pixel_ratio_runs[$dpi-1]
      Confirm-Condition ($run.device_pixel_ratio -eq $dpi -and $run.startup -eq 'passed' -and $run.actions -eq 'passed' -and $run.round_trip -eq 'passed' -and $run.stability -eq 'passed') "分辨率自检失败 $item $dpi"
      Confirm-Condition ($run.steps.Count -eq $expected.steps.Count -and $run.scenes.Count -ge 2) "操作不完整 $item $dpi"
      foreach($scene in $run.scenes){
        Confirm-Condition ($scene.listener_called -and $scene.frame -eq 'observed' -and $scene.visual.luma_std -gt 4.5) "切页未出画 $item $dpi"
      }
      foreach ($s in $run.steps){
        Confirm-Condition (($expected.steps.id -contains $s.id) -and $s.status -eq 'passed' -and $s.dispatch -eq 'sent' -and $s.sent_events -ge 2 -and -not $s.error_code) "触控失败 $item $dpi $($s.id)"
      }
      Confirm-Condition ((Test-Path -LiteralPath (Join-Path $evidence "dpr-$dpi-feed-first-screen.png")) -and @((Get-ChildItem -Path "$evidence\dpr-$dpi-action-*.png")).Count -eq $expected.steps.Count) "截图缺失 $item $dpi"
    }
    $steps=2*$expected.steps.Count
  } else {
    Confirm-Condition ($t.visuals[0].scene -match 'detail') '未证明详情冷启动'
    $steps=0
  }
  $rows+=[pscustomobject]@{suite=$item; inputSteps=$steps; firstPlayable=$r.first_playable_frame_ms; startup=$t.startup; actions=$t.actions; roundTrip=$t.round_trip; audioStarts=@($logs|Where-Object {$_ -like '*HTMLAudioElement.play*'}).Count; runtimeErrors=$r.errors.Count}
}
$summary=[pscustomobject]@{sha256=$hash;title=$check.name;zipBytes=$zipBytes;cli=$t.cli_version;browser=$t.environment.browser; staticWarnings=$check.warnings; totalSteps=($rows.inputSteps|Measure-Object -Sum).Sum;scenarios=$rows}
$summary|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $folder 'verified.json') -Encoding utf8NoBOM
$rows|Format-Table -AutoSize
Write-Output "$($summary.totalSteps) touch steps / $($summary.zipBytes) bytes"
