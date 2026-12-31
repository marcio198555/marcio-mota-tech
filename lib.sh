# helpers for jobs/*.sh (sourced)
set +e +o pipefail
H=https://huggingface.co
get() { [ -s "m/$1" ] || curl -sSL --fail --retry 5 --retry-all-errors -o "m/$1" "$2" || echo "LOST $1"; }
need() { # MODEL : its files, all at once
  case $1 in
    mage) get mage.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/diffusion_models/mage_flow_edit_turbo_bf16.safetensors & get mage-vae.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/vae/mage_flow_vae_bf16.safetensors &
          get vl4.gguf $H/Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/Qwen3VL-4B-Instruct-Q8_0.gguf & get vl4-eye.gguf $H/Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/mmproj-Qwen3VL-4B-Instruct-F16.gguf & ;;
    free) get mage-free.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/diffusion_models/mage_flow_turbo_bf16.safetensors & get mage-vae.safetensors $H/Comfy-Org/Mage-Flow/resolve/main/vae/mage_flow_vae_bf16.safetensors & get vl4.gguf $H/Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/Qwen3VL-4B-Instruct-Q8_0.gguf & ;;
    klein) get klein.gguf $H/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q8_0.gguf & get klein-vae.safetensors $H/Comfy-Org/flux2-klein-4B/resolve/main/split_files/vae/flux2-vae.safetensors & get q4.gguf $H/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q8_0.gguf & ;;
    qwen) get qwen.gguf $H/unsloth/Qwen-Image-Edit-2511-GGUF/resolve/main/qwen-image-edit-2511-Q4_0.gguf & get qwen-vae.safetensors $H/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors &
          get vl7.gguf $H/mradermacher/Qwen2.5-VL-7B-Instruct-GGUF/resolve/main/Qwen2.5-VL-7B-Instruct.Q4_K_M.gguf & get vl7-eye.gguf $H/mradermacher/Qwen2.5-VL-7B-Instruct-GGUF/resolve/main/Qwen2.5-VL-7B-Instruct.mmproj-f16.gguf &
          get light.safetensors $H/lightx2v/Qwen-Image-Edit-2511-Lightning/resolve/main/Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors & ;;
    seedvr2) get seedvr2.safetensors $H/Comfy-Org/SeedVR2/resolve/main/diffusion_models/${SV:-seedvr2_3b_int8_convrot}.safetensors & get seedvr2-vae.safetensors $H/Comfy-Org/SeedVR2/resolve/main/vae/seedvr2_ema_vae_fp16.safetensors & ;;
    depth) get depth.onnx $H/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx & pip install -q onnxruntime 2>&1 | tail -1 ;;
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
shot() { # NAME : a picture m/up-out.png becomes out/NAME.webp (as good as lossless)
  python3 -c "
from PIL import Image; im=Image.open('m/up-out.png').convert('RGB'); print(im.size); im.save('out/$1.webp',quality=96,method=5)"; }
seed2() { # IN OUT W H : SeedVR2: the picture is first made larger softly, then redrawn sharp in one step
  python3 -c "
from PIL import Image; Image.open('$1').convert('RGB').resize(($3,$4),Image.BICUBIC).save('m/up-in.png')"
  ( time sdbin/sd-cli -M dgl --script dgl/seedvr2.dgl -t 4 -v ) > out/$2.log 2>&1; grep -aE "error|\[E\]|completed in|real" out/$2.log | tail -12; [ -s m/up-out.png ] && shot $2; mv m/up-out.png keepraw/$2.png 2>/dev/null; keep "$2"; }
esr() { # IN OUT : Real-ESRGAN, four times
  ( time sdbin/sd-cli -M upscale --upscale-model m/esrgan.pth -i $1 -o m/up-out.png -t 4 -v ) > out/$2.log 2>&1; grep -aE "error|\[E\]|completed in|real" out/$2.log | tail -8; [ -s m/up-out.png ] && shot $2; mv m/up-out.png keepraw/$2.png 2>/dev/null; keep "$2"; }
mage() { # OUT W H SEED PROMPTFILE REF [HOLD] [own|old] [MASK] : one picture with Mage-Flow edit turbo, through a script; HOLD 0.94 to 0.98: starts from the sketch under that much noise
  local O=$1 W=$2 HH=$3 S=$4 P=$5 R=$6; mkdir -p keepraw
  if [ ! -s "$R" ]; then echo "== $O: reference $R is missing"; return 1; fi; cp $P out/$O-prompt.txt 2>/dev/null
  python3 dgl/mage.py m/$O.dgl $R m/$O.png $W $HH $S $P ${7:-1} ${8:-${ROW:-own}} ${9:--} && sdbin/sd-cli -M dgl --script m/$O.dgl --check 2>&1 | tail -3
  echo "== $O mage ${W}x$HH seed $S $(date -u +%T)"
  ( time sdbin/sd-cli -M dgl --script m/$O.dgl -t 4 -v ) > out/$O.log 2>&1
  tr '\r' '\n' < out/$O.log | grep -aoE "[0-9.]+s/it|(sample|vae_encode|vae_decode|encode_prompt|execution) completed in [0-9.]+ s|^real.*|^\[E\].{0,200}" | awk '!a[$0]++' | tail -14
  if [ -s m/$O.png ]; then python3 -c "
from PIL import Image; im=Image.open('m/$O.png').convert('RGB'); im.save('out/$O.webp',lossless=True,method=4); im.resize((im.width//2,im.height//2),Image.LANCZOS).save('out/$O.jpg',quality=88)"; mv m/$O.png keepraw/; fi
  keep "$O"; }
close() { # OUT PICTURE x y side SIZE SEED PROMPTFILE : a square of a finished picture (parts of its width / height; side = part of the width) is repainted large
  python3 -c "
from PIL import Image; im=Image.open('$2').convert('RGB'); W,H=im.size; s=$5*W; x=max(0,min(W-s,$3*W-s/2)); y=max(0,min(H-s,$4*H-s/2)); im.crop((round(x),round(y),round(x+s),round(y+s))).resize(($6,$6),Image.LANCZOS).save('m/$1-ref.png'); open('out/$1.txt','w').write('%.6f %.6f %.6f %.6f'%(x/W,y/H,s/W,s/H))"
  mage $1 $6 $6 $7 $8 m/$1-ref.png ${9:-1}; }
run() { # OUT : runs m/OUT.dgl, which writes m/OUT.png, and keeps the result
  local O=$1; sdbin/sd-cli -M dgl --script m/$O.dgl --check 2>&1 | tail -2; echo "== $O $(date -u +%T)"
  ( time sdbin/sd-cli -M dgl --script m/$O.dgl -t 4 -v ) > out/$O.log 2>&1
  tr '\r' '\n' < out/$O.log | grep -aoE "[0-9.]+s/it|(sample|vae_encode|vae_decode|encode_prompt|execution) completed in [0-9.]+ s|^real.*|^\[E\].{0,300}" | awk '!a[$0]++' | tail -14
  if [ -s m/$O.png ]; then python3 -c "
from PIL import Image; im=Image.open('m/$O.png').convert('RGB'); im.save('out/$O.webp',lossless=True,method=4); im.resize((im.width//2,im.height//2),Image.LANCZOS).save('out/$O.jpg',quality=88)"; mkdir -p keepraw; mv m/$O.png keepraw/; fi
  keep "$O"; }
free() { # OUT W H SEED PROMPTFILE START MASK|- SIGMAS
  python3 dgl/free.py m/$1.dgl $6 $7 m/$1.png $2 $3 $4 $5 $8 && run $1; }
kedit() { # OUT W H SEED PROMPTFILE REF [REFWIDTH] : klein looks at a reference
  python3 dgl/klein.py edit m/$1.dgl $6 m/$1.png $2 $3 $4 $5 $7 && run $1; }
kfree() { # OUT W H SEED PROMPTFILE START MASK|- SIGMAS : klein starts from a noisy picture
  python3 dgl/klein.py free m/$1.dgl $6 $7 m/$1.png $2 $3 $4 $5 $8 && run $1; }
dist() { # NAME... : distances of finished pictures (keepraw/NAME.png or ref/acc/NAME.webp), 18 s each -> out/NAME-z.png
  [ -s m/depth.onnx ] || need depth; for n in "$@"; do f=keepraw/$n.png; [ -s $f ] || f=ref/acc/$n.webp; [ -s $f ] && python3 depth.py $f out/$n-z.png; done; keep "distances"; }
large() { # NAME W H : an accepted picture (ref/acc/NAME.webp) enlarged by SeedVR2 -> out/NAME-big.webp
  [ -s m/seedvr2.safetensors ] || need seedvr2; seed2 ref/acc/$1.webp $1-big ${2:-1536} ${3:-3072}; }
films() { # NAME... : opening films of finished pictures (ref/fin)
  command -v ffmpeg > /dev/null || (sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg) > /dev/null 2>&1; for n in "$@"; do python3 film/run.py $n; keep "film $n"; done; }
[ -f tasks.sh ] && . ./tasks.sh
