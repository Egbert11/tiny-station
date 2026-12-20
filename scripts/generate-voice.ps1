$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$repo = Split-Path $PSScriptRoot -Parent
node (Join-Path $PSScriptRoot 'prepare-voice.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Voice manifest generation failed' }
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $synth.SelectVoice('Microsoft Huihui Desktop')
  $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
  $manifest = Get-Content -Raw -Encoding utf8 (Join-Path $repo 'public/voice/manifest.json') | ConvertFrom-Json
  foreach ($entry in $manifest.PSObject.Properties) {
    $target = Join-Path $repo ('public' + $entry.Value)
    if (Test-Path -LiteralPath $target) { continue }
    $synth.SetOutputToWaveFile($target, $format)
    $synth.Speak($entry.Name)
    $synth.SetOutputToNull()
  }
} finally { $synth.Dispose() }
