"""python3 dgl/mage.py OUT.dgl REF OUTPNG W H SEED PROMPTFILE [HOLD] [own|old] [MASK|-] : writes the script for one picture with Mage-Flow edit turbo.
The full reference goes through the vae; the text model gets a small copy, 384 on its long side, as in the training of the model (its guide: vl_cond_long_edge 384); ROW "old": 1024, as in the first good probes.
Noise per step as in the model's own guide (rectified flow, shift 6, four steps): 1, .947, .857, .667, 0. (The program's own "discrete" row would be 1, .923, .75, .006, 0: its last step does nothing; ROW "old" = this one without the idle step, three steps.)
HOLD below 1 (0.94 to 0.98): the painting does not start from pure noise but from the sketch under that much noise: the large forms and the empty sky stay where they are (but the clay stays too: 1 is better).
MASK (white = paint, black = keep): there the sky of the sketch stays as it is through all steps, and already the first step gets a hint of it; everywhere else the painter is free."""
import sys, json
from PIL import Image
out,ref,png,W,H,seed,pf=sys.argv[1:8]; W,H=int(W),int(H); hold=float(sys.argv[8]) if len(sys.argv)>8 else 1.0
row=sys.argv[9] if len(sys.argv)>9 else 'own'; im=Image.open(ref).convert('RGB'); im.resize((W,H),Image.LANCZOS).save('m/ref-full.png'); k=(384 if row=='own' else 1024 if W!=H else 512)/max(W,H); eye=(round(W*k/32)*32,round(H*k/32)*32); im.resize(eye,Image.LANCZOS).save('m/ref-eye.png')
text=' '.join(open(pf).read().split()); t=1024 if W*H>1000000 else 768
sh=lambda x: 6*x/(1+5*x); un=lambda s: s/(6-5*s); t0=un(hold); T=(1,.75,.5,.25) if row=='own' else (1,.667,.334); sig=[round(sh(t0*t),4) for t in T]+[0.0]
mask=sys.argv[10] if len(sys.argv)>10 else '-'; M=mask!='-'
if M: Image.open(mask).convert('L').resize((W//16,H//16),Image.BOX).save('m/sky-mask.png')
base='tensor::zeros(latent_shape(vae, width = width, height = height))' if hold>=1 and not M else 'reference_latent'
begin='start = add_noise(predict, base, noise, sigma = sigmas[0])' if not M else """free = image::to_f32(image::load("m/sky-mask.png", channels = 1))
    held = add_noise(predict, base, noise, sigma = 0.94)
    open_ = add_noise(predict, base, noise, sigma = sigmas[0])
    start = tensor::lerp(held, open_, weight = free)"""
paint='method = "euler", rng = rng' if not M else 'method = "euler", base = base, denoise_mask = free, rng = rng'
open(out,'w').write(f'''# version: 0.0.0
var {{
    prompt = {json.dumps(text)}
    width = {W}
    height = {H}
    seed = {seed}
}}

fn main() {{
    reference = image::to_f32(image::load("m/ref-full.png"), channels = 3)
    eye = image::to_f32(image::load("m/ref-eye.png"), channels = 3)
    model = load_dit("m/mage.safetensors", family = "mage_flow", wtype = "q8_0")
    text = load_text_encoder("m/vl4.gguf", family = "mage_flow", vision_path = "m/vl4-eye.gguf")
    vae = load_vae("m/mage-vae.safetensors", family = "mage_flow")
    encode_rng = make_rng("cuda", seed = seed)
    reference_latent = vae_to_dit_latents(vae, vae_encode(vae, reference, rng = encode_rng, tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25)))
    base = {base}
    condition = encode_prompt(text, prompt, width = width, height = height, media = [eye])
    predict = predictor(model, condition, ref_latents = [reference_latent], ref_index_mode = "increase")
    sigmas = tensor::vector([{', '.join(str(s) for s in sig)}])
    rng = make_rng("cuda", seed = seed)
    noise = tensor::randn_like(base, rng = rng)
    {begin}
    latent = sample(start, sigmas, predict = predict, {paint})
    picture = vae_decode(vae, dit_to_vae_latents(vae, latent), tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25))
    saved_path = image::save({json.dumps(png)}, picture)
    return {{output_path = saved_path}}
}}
''')
print(len(text.split()),'words; small copy',eye,'; noise',sig)
