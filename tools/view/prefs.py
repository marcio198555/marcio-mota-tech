"""A player of level 6 for the phone tests (shared_prefs/fletch.xml): python3 prefs.py [level=6] > fletch.xml"""
import html, json, sys
n = int(dict(a.split('=') for a in sys.argv[1:]).get('level', 6))
d = {'v': 1, 'level': n, 'wins': n - 1, 'born': 1, 'age': {'g': 3, 'at': 4e12}, 'settings': {'style': 'family', 'view': '2d'}, 'seen': {k: True for k in ('lock', 'fog', 'bomb', 'zoom', 'blocked', 'peek')}, 'wrote': 9}
print("<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n    <string name=\"save\">" + html.escape(json.dumps(d)) + '</string>\n</map>')
