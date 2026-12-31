"""Writes the rules of the kart races online (v1/kw, v1/k) into rules.json; the rules of the duel stay as they are.
   python3 kart_rules.py   (then test with server.mjs; the owner of the project puts rules.json on the real server)"""
import json, pathlib, collections
P = pathlib.Path(__file__).with_name('rules.json')
A = 'auth !== null'
S = range(8)
ANY = lambda path, uid='auth.uid': '(' + ' || '.join(f"root.child({path} + '/q/{i}/u').val() === {uid}" for i in S) + ')'
MEMBER = ANY("'v1/k/' + $r")
READ = '(' + ' || '.join(f"data.child('q/{i}/u').val() === auth.uid" for i in S) + ')'
EMPTY = ' && '.join(f"!newData.child('q/{i}').exists()" for i in S if i)
ALONE = ' && '.join(f"(!data.child('q/{i}/u').exists() || data.child('q/{i}/u').val() === auth.uid || data.child('q/{i}/x').val() === true || data.child('q/{i}/h').val() < now - 30000)" for i in S)
DEAD = ' && '.join(f"(!data.child('q/{i}/u').exists() || data.child('q/{i}/x').val() === true || data.child('q/{i}/h').val() < now - 120000)" for i in S)
num = lambda lo, hi: {'.validate': f'newData.isNumber() && newData.val() >= {lo} && newData.val() <= {hi} && newData.val() % 1 === 0'}
NOW = {'.validate': 'newData.val() === now'}
NO = {'.validate': 'false'}
KEY = "newData.isString() && newData.val().matches(/^[A-Za-z0-9_-]{10}$/)"

# one rule for all eight seats: $q is the number of the seat (short enough to be read, and to be typed into the console)
SEAT = '$q.matches(/^[0-7]$/)'
MINE = "root.child('v1/k/' + $r + '/q/' + $q + '/u').val() === auth.uid"

def seat():
    # (nobody sits twice; his own seat is the first case, so all eight may be asked here)
    others = ' && '.join(f"root.child('v1/k/' + $r + '/q/{j}/u').val() !== auth.uid" for j in S)
    return {
        # my own seat I may change; a free one (or one somebody has left) I may take with the key of the room
        '.write': f"{A} && newData.exists() && newData.child('u').val() === auth.uid && (data.child('u').val() === auth.uid || ((!data.exists() || data.child('x').val() === true) && root.child('v1/k/' + $r + '/k').exists() && newData.child('k').val() === root.child('v1/k/' + $r + '/k').val() && root.child('v1/k/' + $r + '/at').val() > now - 3600000 && {others}))",
        '.validate': SEAT + " && newData.hasChildren(['u', 'k', 'n', 'y', 'z', 'l', 'at', 'h'])",
        'u': {'.validate': 'newData.val() === auth.uid'}, 'k': {'.validate': KEY},
        'n': num(0, 999), 'y': num(0, 255), 'z': num(0, 31), 'l': num(0, 99), 'at': NOW, 'h': NOW, 'e': num(0, 9999), 'w': num(0, 9),
        'x': {'.validate': 'newData.val() === true'}, '$other': NO}

def line():
    return {'.write': f"{A} && newData.exists() && {MINE}",
            '.validate': SEAT + " && newData.isString() && newData.val().length <= 600 && newData.val().matches(/^[A-Za-z0-9_.~-]+$/)"}

def finish():
    go = "root.child('v1/k/' + $r + '/r/' + $n + '/go').val()"
    return {'.write': f"{A} && newData.exists() && !data.exists() && {MINE}",
            # a time that fits the clock of the server: the race clock starts 5 s after « go »
            '.validate': f"{SEAT} && root.child('v1/k/' + $r + '/r/' + $n + '/go').exists() && newData.isNumber() && newData.val() >= 20000 && newData.val() <= 900000 && newData.val() <= now - {go} - 5000 + 4000 && newData.val() >= now - {go} - 5000 - 30000"}

def seats(f): return {'$q': f()}

kw = {'$c': {
    '.read': A,
    '.write': f"{A} && (newData.exists() ? (!data.exists() || data.child('u').val() === auth.uid || data.child('at').val() < now - 12000) : (data.child('u').val() === auth.uid || data.child('at').val() < now - 12000 || root.child('v1/k/' + data.child('s').val() + '/r/0').exists()))",
    '.validate': "$c.matches(/^[0-3]$/) && newData.hasChildren(['u', 's', 'k', 'at'])",
    'u': {'.validate': 'newData.val() === auth.uid'},
    's': {'.validate': "newData.isString() && newData.val().matches(/^(0|[1-9][0-9]{0,2})$/) && root.child('v1/k/' + newData.val() + '/at').val() > now - 60000 && !root.child('v1/k/' + newData.val() + '/r/0').exists() && " + ANY("'v1/k/' + newData.val()")},
    'k': {'.validate': "newData.isString() && newData.val() === root.child('v1/k/' + newData.parent().child('s').val() + '/k').val()"},
    'at': NOW, '$other': NO}}

k = {'$r': {
    '.read': f"{A} && {READ}",
    # only making a room (or using an old one again) and clearing it; everything else is allowed place by place below
    '.write': f"{A} && (newData.exists() ? ((!data.exists() || data.child('at').val() < now - 3600000 || (data.child('at').val() < now - 120000 && {DEAD})) && newData.child('q/0/u').val() === auth.uid && {EMPTY} && !newData.child('r').exists() && !newData.child('p').exists() && !newData.child('f').exists()) : (data.child('at').val() < now - 3600000 || ({READ} && {ALONE})))",
    '.validate': "$r.matches(/^(0|[1-9][0-9]{0,2})$/) && newData.hasChildren(['k', 'c', 'at', 'q'])",
    'k': {'.validate': KEY}, 'c': num(0, 3), 'v': num(0, 999), 'o': num(0, 1), 'at': NOW,
    'q': seats(seat),
    'r': {'$n': {'.write': f"{A} && newData.exists() && !data.exists() && {MEMBER}",
                 '.validate': "$n.matches(/^[0-9]$/) && newData.hasChildren(['m', 'd', 'at'])",
                 'm': num(0, 63), 'd': num(0, 4294967295), 'at': NOW,
                 'go': {'.write': f"{A} && newData.exists() && !data.exists() && data.parent().exists() && {MEMBER}", '.validate': 'newData.val() === now'},
                 '$other': NO}},
    'p': seats(line),
    'f': {'$n': dict(seats(finish), **{'.validate': '$n.matches(/^[0-9]$/)'})},
    '$other': NO}}

def block(name, node):
    text = json.dumps({name: node}, indent=2, ensure_ascii=False)[2:-2]
    return '\n'.join('    ' + x for x in text.split('\n'))

text = P.read_text()
A0, A1 = '      "kw": ', '      "$other": { ".validate": "false" }\n    }\n  }\n}'
if '\n' + A0 in text:  # written before: take it out again
    a = text.index('\n' + A0) + 1
    text = text[:a] + text[text.rindex(A1):]
cut = text.rindex(A1)
text = text[:cut] + block('kw', kw) + ',\n' + block('k', k) + ',\n' + text[cut:]
json.loads(text)
P.write_text(text)
print('written', len(text))
