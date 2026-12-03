#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "$0")" && pwd)"
prototype_dir="$(cd "$script_dir/.." && pwd)"
input_video="$prototype_dir/dist/media/sofiacare-demo-silent.mp4"
output_video="$prototype_dir/dist/media/sofiacare-demo.mp4"
work_dir="$prototype_dir/output/voiceover"
voice_track="$work_dir/voiceover-master.wav"
voice="en-GB-SoniaNeural"
rate="+15%"

mkdir -p "$work_dir"

lines=(
  "Meet SofiaCare, the diabetes companion helping adolescents make daily decisions with clarity and confidence."
  "When glucose falls, Sofia sees the next safe action and a clear emergency boundary."
  "Meals and daily context are logged in seconds, without calculating insulin doses."
  "Fourteen-day patterns create focused clinical conversations."
  "Care plans unite skills, contacts and progress."
  "Granular sharing keeps Sofia informed and in control."
  "Clinicians see concise flags, without implying continuous surveillance."
  "SofiaCare unites safety, autonomy and care. A functional prototype using synthetic data only."
)

delays=(0 6700 12300 17400 21300 24800 28800 33250)

inputs=()
filters=()
mix_labels=""

for index in "${!lines[@]}"; do
  clip_number=$((index + 1))
  clip="$work_dir/voice-${clip_number}.mp3"
  uvx --from edge-tts edge-tts --voice "$voice" --rate="$rate" \
    --text "${lines[$index]}" --write-media "$clip"
  inputs+=( -i "$clip" )
  input_number=$index
  label="v${clip_number}"
  filters+=("[${input_number}:a]adelay=${delays[$index]}|${delays[$index]},volume=1.0[${label}]")
  mix_labels+="[${label}]"
done

filter_chain="$(IFS=';'; echo "${filters[*]}");${mix_labels}[8:a]amix=inputs=9:duration=longest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=7[aout]"

ffmpeg -y "${inputs[@]}" -f lavfi -t 40.44 -i "anullsrc=r=48000:cl=mono" \
  -filter_complex "$filter_chain" \
  -map "[aout]" -t 40.44 -c:a pcm_s16le -ar 48000 "$voice_track"

ffmpeg -y -i "$input_video" -i "$voice_track" \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac_at -b:a 192k -ar 48000 \
  -metadata:s:a:0 language=eng -metadata:s:a:0 title="English female voice-over" \
  -movflags +faststart -t 40.44 "$output_video"

printf '%s\n' "$output_video"
