"""python3 go.py <world> ... : writes jobs.json: film (720 x 1440) and last picture with its distances (1080 x 2160) of these worlds, by day and by night. Commit and push starts the farm."""
import json, os, sys
J = []
for w in sys.argv[1:]:
    job = w if os.path.exists(f'jobs/{w}.py') else f'w_{w}'
    for light in ('day', 'night'):
        J.append(dict(job=job, name=f'{w}-{light}', frames=126, shards=10, crf=17, env=f'LIGHT={light} Q=.66667 SPP=24'))
        J.append(dict(job=job, name=f'{w}-{light}-still', frames='=125', env=f'LIGHT={light} Q=1 SPP=72', q=94))
json.dump(J, open('jobs.json', 'w'), indent=1); print(len(J), 'jobs', sum(j.get('shards', 1) for j in J), 'machines')
