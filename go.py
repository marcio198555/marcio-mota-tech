"""python3 go.py [stills] <world> ... : writes jobs.json: film (720 x 1440) and last picture with its distances (4K: 2160 x 4320) of these worlds, by day and by night. Commit and push starts the farm."""
import json, os, sys
J = []; only = 'stills' in sys.argv[1:2]
if sys.argv[1:2] == ['big']:  # python3 go.py big meadow-day desert-night ... : films with full height for the trailer (1080 x 2160)
    for n in sys.argv[2:]:
        w, light = n.rsplit('-', 1); job = w if os.path.exists(f'jobs/{w}.py') else f'w_{w}'
        J.append(dict(job=job, name=f'{n}-big', frames=126, shards=14, crf=14, env=f'LIGHT={light} Q=1 SPP=32'))
    json.dump(J, open('jobs.json', 'w'), indent=1); print(len(J), 'films'); sys.exit()
for w in sys.argv[1 + only:]:
    job = w if os.path.exists(f'jobs/{w}.py') else f'w_{w}'
    for light in ('day', 'night'):
        if not only: J.append(dict(job=job, name=f'{w}-{light}', frames=126, shards=10, crf=17, env=f'LIGHT={light} Q=.66667 SPP=24'))
        J.append(dict(job=job, name=f'{w}-{light}-still', frames='=125', env=f'LIGHT={light} Q=2 SPP=48', q=92))
json.dump(J, open('jobs.json', 'w'), indent=1); print(len(J), 'jobs', sum(j.get('shards', 1) for j in J), 'machines')
