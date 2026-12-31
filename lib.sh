# helpers for jobs/*.sh (sourced)
set +e +o pipefail
H=https://huggingface.co
get() { [ -s "m/$1" ] || curl -sSL --fail --retry 5 --retry-all-errors -o "m/$1" "$2" || echo "LOST $1"; }
need() { # MODEL : its files, all at once
  case $1 in
    mage) get mage.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/diffusion_models/mage_flow_edit_turbo_bf16.safetensors & get mage-vae.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/vae/mage_flow_vae_bf16.safetensors &
          get vl4.gguf $H/Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/Qwen3VL-4B-Instruct-Q8_0.gguf & get vl4-eye.gguf $H/Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/mmproj-Qwen3VL-4B-Instruct-F16.gguf & ;;
    klein) get klein.gguf $H/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q8_0.gguf & get klein-vae.safetensors $H/Comfy-Org/flux2-klein-4B/resolve/main/split_files/vae/flux2-vae.safetensors & get q4.gguf $H/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q8_0.gguf & ;;
    qwen) get qwen.gguf $H/unsloth/Qwen-Image-Edit-2511-GGUF/resolve/main/qwen-image-edit-2511-Q4_0.gguf & get qwen-vae.safetensors $H/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors &
          get vl7.gguf $H/mradermacher/Qwen2.5-VL-7B-Instruct-GGUF/resolve/main/Qwen2.5-VL-7B-Instruct.Q4_K_M.gguf & get vl7-eye.gguf $H/mradermacher/Qwen2.5-VL-7B-Instruct-GGUF/resolve/main/Qwen2.5-VL-7B-Instruct.mmproj-f16.gguf &
          get light.safetensors $H/lightx2v/Qwen-Image-Edit-2511-Lightning/resolve/main/Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors & ;;
    esrgan) get esrgan.pth https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth & ;;
  esac; wait; ls -la m | awk '{print $5,$9}'; }
keep() { # everything in out/ so far goes to the branch of this job
  rm -rf /tmp/k; mkdir /tmp/k; cp -r out/. /tmp/k/; ( cd /tmp/k; for f in *.log; do [ -f "$f" ] && tail -c 40000 "$f" > x && mv x "$f"; done; echo "$1  $(date -u +%T)  $KIND" > STATE.txt
  git init -q; git add -A; git -c user.name=fletch -c user.email=fletch@users.noreply.github.com commit -qm "Worlds: $JOB: $1"; for i in 1 2 3; do git push -qf "https://x-access-token:$TOKEN@github.com/$GITHUB_REPOSITORY" HEAD:refs/heads/fletch-worlds-out/$JOB && break; sleep 9; done ); }
paint() { # MODEL OUT W H SEED PROMPTFILE REF... : one picture; TYPE=q8_0 (weights), STEPS=4, TILE=1024x1024
  local M=$1 O=$2 W=$3 HH=$4 S=$5 P=$6 A; shift 6; local R=() n=0; for r in "$@"; do n=$((n+1)); python3 -c "
from PIL import Image; im=Image.open('$r').convert('RGB'); im.resize(($W,$HH),Image.LANCZOS).save('m/ref$n.png')"; R+=(-r m/ref$n.png); done
  case $M in
    mage) A="--diffusion-model m/mage.safetensors --type ${TYPE:-q8_0} --llm m/vl4.gguf --llm_vision m/vl4-eye.gguf --vae m/mage-vae.safetensors";;
    klein) A="--diffusion-model m/klein.gguf --llm m/q4.gguf --vae m/klein-vae.safetensors";;
    qwen) A="--diffusion-model m/qwen.gguf --llm m/vl7.gguf --llm_vision m/vl7-eye.gguf --vae m/qwen-vae.safetensors --flow-shift 3 --model-args qwen_image_zero_cond_t=true --lora-model-dir m";;
  esac
  local TS=${TILE:-1024x1024}; [ $M != mage ] && TS=${TILE:-512x512}
  local T="$(cat $P)"; [ $M = qwen ] && T="$T <lora:light:1>"
  echo "== $O $M ${W}x$HH seed $S $(date -u +%T)"
  ( time sdbin/sd-cli $A "${R[@]}" -p "$T" --steps ${STEPS:-4} --cfg-scale 1 --sampling-method euler -W $W -H $HH --seed $S --vae-tiling --vae-tile-size $TS --vae-tile-overlap 0.25 -t 4 -v -o out/$O.png ) > out/$O.log 2>&1 || true
  grep -aoE "[0-9.]+s/it|(sample|vae_encode|vae_decode|encode_prompt|execution) completed in [0-9.]+ s|compute buffer size: [0-9.]+ [MG]B|\[E\].*|real.*" out/$O.log | awk '!a[$0]++' | tail -14
  if [ -s out/$O.png ]; then python3 -c "
from PIL import Image; im=Image.open('out/$O.png').convert('RGB'); im.save('out/$O.webp',lossless=True,method=4); im.resize((im.width//2,im.height//2),Image.LANCZOS).save('out/$O.jpg',quality=88)"; mkdir -p keepraw; mv out/$O.png keepraw/; fi
  keep "$O"; }
