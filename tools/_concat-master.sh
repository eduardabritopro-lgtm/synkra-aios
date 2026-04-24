#!/bin/bash
# Quem Cuida do Fogo — Master concatenation script
# Cuts each 8s Veo clip to the brief's specified duration and concatenates into a master film.
# Usage: bash _concat-master.sh
set -e

OUT="C:/Users/eduar/OneDrive/Documentos/Claude/Projects/Franchising/squads/tools/gemini-output"
cd "$OUT"

# Scene durations from brief (section 5)
# Format: scene_num:seconds
DURATIONS=(
  "01:3"
  "02:4"
  "03:5"
  "04:4"
  "05:4"
  "06:4"
  "07:4"
  "08:4"
  "09:4"
  "10:4"
  "11:5"
  "12:7"
  "13:6"
  "14:7"
  "15:6"
  "16:4"
)

# Step 1: Trim each clip to target duration (Veo always returns 8s; brief wants 3-7s)
# Re-encode with consistent codec/params for safe concat.
mkdir -p _trimmed
> _concat-list.txt

for entry in "${DURATIONS[@]}"; do
  num="${entry%%:*}"
  dur="${entry##*:}"
  src="quem-cuida-do-fogo-${num}.mp4"
  dst="_trimmed/scene-${num}.mp4"
  if [ ! -f "$src" ]; then
    echo "WARNING: $src missing, skipping"
    continue
  fi
  echo "Trimming scene ${num} to ${dur}s..."
  ffmpeg -y -loglevel error -i "$src" -t "$dur" \
    -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
    -c:a aac -b:a 192k -ar 48000 -ac 2 \
    -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=black,fps=24" \
    "$dst"
  echo "file '_trimmed/scene-${num}.mp4'" >> _concat-list.txt
done

# Step 2: Concatenate all trimmed clips into master
echo ""
echo "Concatenating all scenes into master..."
ffmpeg -y -loglevel error -f concat -safe 0 -i _concat-list.txt \
  -c copy "QUEM-CUIDA-DO-FOGO-MASTER.mp4"

# Step 3: Report
echo ""
echo "===== RESULT ====="
ls -la "QUEM-CUIDA-DO-FOGO-MASTER.mp4"
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 "QUEM-CUIDA-DO-FOGO-MASTER.mp4"
echo "Done."
