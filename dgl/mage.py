"""python3 dgl/mage.py OUT.dgl REF OUTPNG W H SEED PROMPTFILE [EYE_WIDTH] : writes the script for one picture with Mage-Flow edit turbo.
The full reference goes through the vae, only a small copy to the text model (its context holds 2112 tokens; a picture of 1024x2048 alone would fill it)."""
import sys, json
from PIL import Image
out,ref,png,W,H,seed,pf=sys.argv[1:8]; W,H=int(W),int(H); ew=int(sys.argv[8]) if len(sys.argv)>8 else 512
im=Image.open(ref).convert('RGB'); im.resize((W,H),Image.LANCZOS).save('m/ref-full.png'); im.resize((ew,round(ew*H/W/32)*32),Image.LANCZOS).save('m/ref-eye.png')
text=' '.join(open(pf).read().split())
t=1024 if W*H>1000000 else 768
open(out,'w').write(f'''# version: 0.0.0
var {{
    prompt = {json.dumps(text)}
    width = {W}
    height = {H}
    seed = {seed}
    steps = 4
}}

fn main() {{
    reference = image::to_f32(image::load("m/ref-full.png"), channels = 3)
    eye = image::to_f32(image::load("m/ref-eye.png"), channels = 3)
    model = load_dit("m/mage.safetensors", family = "mage_flow", wtype = "q8_0")
    text = load_text_encoder("m/vl4.gguf", family = "mage_flow", vision_path = "m/vl4-eye.gguf")
    vae = load_vae("m/mage-vae.safetensors", family = "mage_flow")
    encode_rng = make_rng("cuda", seed = seed)
    base = tensor::zeros(latent_shape(vae, width = width, height = height))
    reference_latent = vae_to_dit_latents(vae, vae_encode(vae, reference, rng = encode_rng, tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25)))
    condition = encode_prompt(text, prompt, width = width, height = height, media = [eye])
    predict = predictor(model, condition, ref_latents = [reference_latent], ref_index_mode = "increase")
    sigmas = make_sigmas(predict, latent = base, steps = steps, scheduler = "discrete")
    rng = make_rng("cuda", seed = seed)
    start = add_noise(predict, base, tensor::randn_like(base, rng = rng), sigma = sigmas[0])
    latent = sample(start, sigmas, predict = predict, method = "euler", rng = rng)
    picture = vae_decode(vae, dit_to_vae_latents(vae, latent), tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25))
    saved_path = image::save({json.dumps(png)}, picture)
    return {{output_path = saved_path}}
}}
''')
print(len(text.split()),'words;',ew//32*round(ew*H/W/32),'picture tokens for the text model')
