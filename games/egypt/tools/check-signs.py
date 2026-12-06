# Checks every sign in data.js against its official Unicode name.
import re, sys, unicodedata
src = open(sys.argv[1], encoding='utf-8').read()
bad = 0; n = 0
for code, cp in re.findall(r"^\s*(\w+):\s*\{\s*cp:\s*0x([0-9A-Fa-f]+)", src, re.M):
    m = re.match(r"([A-Z][a-z]?)(\d+)([A-Z]?)$", code)
    name = 'EGYPTIAN HIEROGLYPH %s%03d%s' % (m.group(1).upper(), int(m.group(2)), m.group(3))
    real = unicodedata.lookup(name); n += 1
    if ord(real) != int(cp, 16): bad += 1; print('MISMATCH', code, cp, hex(ord(real)))
# every sign code used in words/cartouches must exist
used = set(re.findall(r"'([A-Z][a-z]?\d+[A-Z]?)'", src))
defined = set(c for c, _ in re.findall(r"^\s*(\w+):\s*\{\s*cp:\s*0x([0-9A-Fa-f]+)", src, re.M))
missing = used - defined
print(n, 'signs checked,', bad, 'mismatches; undefined codes used:', sorted(missing))
sys.exit(1 if bad or missing else 0)
