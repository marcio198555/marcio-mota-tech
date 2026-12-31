"""FLUX.2 klein 4B (Apache 2.0), two ways:
python3 dgl/klein.py edit OUT.dgl REF OUTPNG W H SEED PROMPTFILE [REFWIDTH]          the reference is looked at while painting from nothing
python3 dgl/klein.py free OUT.dgl START MASK|- OUTPNG W H SEED PROMPTFILE SIGMAS     painting starts from the noisy START picture (sketch); mask: white = paint, black = stays"""
import sys, json
from PIL import Image
way,a=sys.argv[1],sys.argv[2:]
def pic(p,w,h,o): Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS).save(o)
def tl(W,H): return f'tiling(tile_size_w = 512, tile_size_h = 512, target_overlap = 0.25)'
HEADER=lambda text,W,H,seed: f'''# version: 0.0.0
var {{
    prompt = {json.dumps(text)}
    width = {W}
    height = {H}
    seed = {seed}
}}

fn main() {{
    pixels = image::to_f32(image::load("m/k-in.png"), channels = 3)
    model = load_dit("m/klein.gguf", family = "flux2_klein")
    text = load_text_encoder("m/q4.gguf", family = "flux2_klein")
    vae = load_vae("m/klein-vae.safetensors", family = "flux2_klein")
    encode_rng = make_rng("cuda", seed = seed)
    seen = vae_to_dit_latents(vae, vae_encode(vae, pixels, rng = encode_rng, tiling = tiling(tile_size_w = 512, tile_size_h = 512, target_overlap = 0.25)))
    condition = encode_prompt(text, prompt, width = width, height = height)
    rng = make_rng("cuda", seed = seed)
'''
FOOT=lambda png: f'''    picture = vae_decode(vae, dit_to_vae_latents(vae, latent), tiling = tiling(tile_size_w = 512, tile_size_h = 512, target_overlap = 0.25))
    saved_path = image::save({json.dumps(png)}, picture)
    return {{output_path = saved_path}}
}}
'''
if way=='edit':
    out,ref,png,W,H,seed,pf=a[:7]; W,H=int(W),int(H); rw=int(a[7]) if len(a)>7 else min(W,720); pic(ref,rw//16*16,round(rw*H/W/16)*16,'m/k-in.png'); text=' '.join(open(pf).read().split())
    body='''    base = tensor::zeros(latent_shape(vae, width = width, height = height))
    predict = predictor(model, condition, ref_latents = [seen], ref_index_mode = "increase")
    sigmas = make_sigmas(predict, latent = base, steps = 4, scheduler = "flux2")
    start = add_noise(predict, base, tensor::randn_like(base, rng = rng), sigma = sigmas[0])
    latent = sample(start, sigmas, predict = predict, method = "euler", rng = rng)
'''
else:
    out,st,mask,png,W,H,seed,pf,sig=a[:9]; W,H=int(W),int(H); pic(st,W,H,'m/k-in.png'); text=' '.join(open(pf).read().split()); M=mask!='-'
    if M: Image.open(mask).convert('L').resize((W//16,H//16),Image.BOX).point(lambda v: 255 if v>150 else 0).save('m/k-mask.png')
    body=f'''    predict = predictor(model, condition)
    sigmas = tensor::vector([{', '.join(s if '.' in s else s+'.0' for s in sig.split(','))}])
    start = add_noise(predict, seen, tensor::randn_like(seen, rng = rng), sigma = sigmas[0])
'''+('''    region = image::to_f32(image::load("m/k-mask.png", channels = 1))
    shape = tensor::shape(seen)
    denoise_mask = tensor::broadcast_to(tensor::interpolate(region, size = [shape[0], shape[1]], mode = "nearest"), [shape[0], shape[1], 1, shape[3]])
    latent = sample(start, sigmas, predict = predict, method = "euler", base = seen, denoise_mask = denoise_mask, rng = rng)
''' if M else '''    latent = sample(start, sigmas, predict = predict, method = "euler", rng = rng)
''')
open(out,'w').write(HEADER(text,W,H,seed)+body+FOOT(png)); print(len(text.split()),'words')
