"""python3 dgl/free.py OUT.dgl START MASK|- OUTPNG W H SEED PROMPTFILE SIGMAS : the text-to-picture version of Mage-Flow (turbo, MIT) starts from a noisy START picture (sketch).
MASK: white = paint, black = stays as it is (the finished film characters). SIGMAS: how much noise at the beginning and per step, e.g. 0.92,0.78,0.55,0.28,0"""
import sys, json
from PIL import Image
out,start,mask,png,W,H,seed,pf,sig=sys.argv[1:10]; W,H=int(W),int(H); Image.open(start).convert('RGB').resize((W,H),Image.LANCZOS).save('m/free-start.png'); M=mask!='-'
if M: Image.open(mask).convert('L').resize((W//16,H//16),Image.BOX).point(lambda v: 255 if v>150 else 0).save('m/free-mask.png')
text=' '.join(open(pf).read().split()); t=1024 if W*H>1000000 else 768
tail='''    region = image::to_f32(image::load("m/free-mask.png", channels = 1))
    shape = tensor::shape(base)
    denoise_mask = tensor::broadcast_to(tensor::interpolate(region, size = [shape[0], shape[1]], mode = "nearest"), [shape[0], shape[1], 1, shape[3]])
    latent = sample(start, sigmas, predict = predict, method = "euler", base = base, denoise_mask = denoise_mask, rng = rng)
''' if M else '''    latent = sample(start, sigmas, predict = predict, method = "euler", rng = rng)
'''
open(out,'w').write(f'''# version: 0.0.0
var {{
    prompt = {json.dumps(text)}
    width = {W}
    height = {H}
    seed = {seed}
}}

fn main() {{
    pixels = image::to_f32(image::load("m/free-start.png"), channels = 3)
    model = load_dit("m/mage-free.safetensors", family = "mage_flow", wtype = "q8_0")
    text = load_text_encoder("m/vl4.gguf", family = "mage_flow")
    vae = load_vae("m/mage-vae.safetensors", family = "mage_flow")
    encode_rng = make_rng("cuda", seed = seed)
    base = vae_to_dit_latents(vae, vae_encode(vae, pixels, rng = encode_rng, tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25)))
    condition = encode_prompt(text, prompt, width = width, height = height)
    predict = predictor(model, condition)
    sigmas = tensor::vector([{', '.join(s if '.' in s else s+'.0' for s in sig.split(','))}])
    rng = make_rng("cuda", seed = seed)
    start = add_noise(predict, base, tensor::randn_like(base, rng = rng), sigma = sigmas[0])
{tail}    picture = vae_decode(vae, dit_to_vae_latents(vae, latent), tiling = tiling(tile_size_w = {t}, tile_size_h = {t}, target_overlap = 0.25))
    saved_path = image::save({json.dumps(png)}, picture)
    return {{output_path = saved_path}}
}}
''')
print(len(text.split()),'words')
