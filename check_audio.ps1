Add-Type -AssemblyName System.Speech
$v = New-Object System.Speech.Synthesis.SpeechSynthesizer
Write-Host "VOIX:"
$v.GetInstalledVoices() | ForEach-Object { Write-Host $_.VoiceInfo.Name }
$v.Dispose()
Write-Host "---OPUS---"
& C:\Users\dfg\ri\node_modules\ffmpeg-static\ffmpeg.exe -hide_banner -encoders 2>&1 | Select-String -Pattern "opus"
Write-Host "---ESPEAK---"
Get-Command espeak-ng,espeak -ErrorAction SilentlyContinue | Select-Object Name,Source