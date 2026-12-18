#!/usr/bin/env python3
"""Split the Blender export of Avi (one big GLB) into the part files the site loads.

    python3 tools/split_avi.py path/to/avi_export.glb models/avi

Writes core.glb (rig, head, neck, eyelids, animations), body_<id>.glb for every Body_* mesh and
hat_<id>.glb for every Hat_* mesh. Mesh and texture bytes are copied untouched (same Draco and
WebP data as the export), so nothing changes visually. Scene "extras" are dropped: Blender writes
its scene properties there, and those can hold private add-on settings such as API keys.
aviParts.js puts the parts back together in the browser.
"""
import json, struct, sys, os, hashlib


def read_glb(path):
    f = open(path, 'rb').read()
    jl = struct.unpack('<I', f[12:16])[0]
    j = json.loads(f[20:20 + jl])
    b0 = 20 + jl + 8
    bl = struct.unpack('<I', f[20 + jl:24 + jl])[0]
    return j, f[b0:b0 + bl]


def write_glb(path, j, binary):
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    binary += b'\0' * (-len(binary) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    with open(path, 'wb') as o:
        o.write(struct.pack('<4sII', b'glTF', 2, total))
        o.write(struct.pack('<I4s', len(js), b'JSON')); o.write(js)
        o.write(struct.pack('<I4s', len(binary), b'BIN\0')); o.write(binary)
    return total


def tex_refs(obj):
    """Yield every {index: n} texture reference inside a material."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k.endswith('Texture') and isinstance(v, dict) and 'index' in v:
                yield v
            yield from tex_refs(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from tex_refs(v)


def subset(j, binary, keep_node, keep_anims):
    j = json.loads(json.dumps(j))  # deep copy
    N = j['nodes']
    # --- nodes
    nmap, nodes = {}, []
    for i, n in enumerate(N):
        if keep_node(i, n):
            nmap[i] = len(nodes); nodes.append(n)
    for n in nodes:
        if 'children' in n:
            n['children'] = [nmap[c] for c in n['children'] if c in nmap]
            if not n['children']: del n['children']
    for s in j['scenes']:
        s['nodes'] = [nmap[c] for c in s['nodes'] if c in nmap]
        s.pop('extras', None)  # Blender scene properties: private add-on settings live here
    j.pop('extras', None)
    j['nodes'] = nodes
    for s in j.get('skins', []):
        s['joints'] = [nmap[c] for c in s['joints']]
        if 'skeleton' in s: s['skeleton'] = nmap[s['skeleton']]
    if keep_anims:
        for a in j.get('animations', []):
            a['channels'] = [c for c in a['channels'] if c['target'].get('node') in nmap]
            for c in a['channels']: c['target']['node'] = nmap[c['target']['node']]
    else:
        j.pop('animations', None)
    # --- meshes
    mmap, meshes = {}, []
    for n in nodes:
        if 'mesh' in n:
            if n['mesh'] not in mmap:
                mmap[n['mesh']] = len(meshes); meshes.append(j['meshes'][n['mesh']])
            n['mesh'] = mmap[n['mesh']]
    j['meshes'] = meshes
    # --- materials, textures, images, samplers
    def remap(items, used):
        order = sorted(used)
        return {o: k for k, o in enumerate(order)}, [items[o] for o in order]
    used = {p['material'] for m in meshes for p in m['primitives'] if 'material' in p}
    matmap, j['materials'] = remap(j['materials'], used)
    for m in meshes:
        for p in m['primitives']:
            if 'material' in p: p['material'] = matmap[p['material']]
    refs = [r for mt in j['materials'] for r in tex_refs(mt)]
    tmap, j['textures'] = remap(j.get('textures', []), {r['index'] for r in refs})
    for r in refs: r['index'] = tmap[r['index']]
    def sources(t):
        out = [t] if 'source' in t else []
        out += [e for e in t.get('extensions', {}).values() if isinstance(e, dict) and 'source' in e]
        return out
    srcs = [s for t in j['textures'] for s in sources(t)]
    imap, j['images'] = remap(j.get('images', []), {s['source'] for s in srcs})
    for s in srcs: s['source'] = imap[s['source']]
    smap, j['samplers'] = remap(j.get('samplers', []), {t['sampler'] for t in j['textures'] if 'sampler' in t})
    for t in j['textures']:
        if 'sampler' in t: t['sampler'] = smap[t['sampler']]
    # --- accessors
    holders = []  # (dict, key) pairs that hold an accessor index
    for m in meshes:
        for p in m['primitives']:
            holders += [(p['attributes'], k) for k in p['attributes']]
            if 'indices' in p: holders.append((p, 'indices'))
            for t in p.get('targets', []): holders += [(t, k) for k in t]
    for s in j.get('skins', []):
        if 'inverseBindMatrices' in s: holders.append((s, 'inverseBindMatrices'))
    for a in j.get('animations', []):
        chan = {c['sampler'] for c in a['channels']}
        sm, a['samplers'] = remap(a['samplers'], chan)
        for c in a['channels']: c['sampler'] = sm[c['sampler']]
        for s in a['samplers']: holders += [(s, 'input'), (s, 'output')]
    amap, j['accessors'] = remap(j['accessors'], {d[k] for d, k in holders})
    for d, k in holders: d[k] = amap[d[k]]
    # --- buffer views + binary
    bholders = []
    for a in j['accessors']:
        if 'bufferView' in a: bholders.append((a, 'bufferView'))
        if 'sparse' in a:
            bholders += [(a['sparse']['indices'], 'bufferView'), (a['sparse']['values'], 'bufferView')]
    for im in j['images']:
        if 'bufferView' in im: bholders.append((im, 'bufferView'))
    for m in meshes:
        for p in m['primitives']:
            d = p.get('extensions', {}).get('KHR_draco_mesh_compression')
            if d: bholders.append((d, 'bufferView'))
    old_views = j['bufferViews']
    bmap, views = remap(old_views, {d[k] for d, k in bholders})
    for d, k in bholders: d[k] = bmap[d[k]]
    out = bytearray()
    for v in views:
        out += b'\0' * (-len(out) % 4)
        start = v.get('byteOffset', 0)
        chunk = binary[start:start + v['byteLength']]
        v['byteOffset'] = len(out); v['buffer'] = 0
        out += chunk
    j['bufferViews'] = views
    j['buffers'] = [{'byteLength': len(out) + (-len(out) % 4)}]
    # --- extension lists
    text = json.dumps({k: j[k] for k in ('meshes', 'materials', 'textures')})
    for key in ('extensionsUsed', 'extensionsRequired'):
        if key in j:
            j[key] = [e for e in j[key] if '"%s"' % e in text]
            if not j[key]: del j[key]
    for k in ('materials', 'textures', 'images', 'samplers', 'animations'):
        if k in j and not j[k]: del j[k]
    return j, bytes(out)


def main(src, outdir):
    j, binary = read_glb(src)
    os.makedirs(outdir, exist_ok=True)
    N = j['nodes']
    joints = {i for s in j.get('skins', []) for i in s['joints']}
    roots = {i for s in j['scenes'] for i in s['nodes']}
    is_part = lambda n: 'mesh' in n and (n['name'].startswith('Body_') or n['name'].startswith('Hat_'))
    files = [('core.glb', lambda i, n: not is_part(n), True)]
    for i, n in enumerate(N):
        if is_part(n):
            kind, ident = n['name'].split('_', 1)
            files.append(('%s_%s.glb' % (kind.lower(), ident), (lambda i2, n2, me=i: i2 == me or i2 in joints or i2 in roots), False))
    total = 0
    for name, keep, anims in files:
        j2, b2 = subset(j, binary, keep, anims)
        # The head mesh shares its name with the Head bone, and three.js then renames one of the two
        # (which one depends on load order). Give the mesh its own name so the bone is always "Head".
        bones = {i for s in j2.get('skins', []) for i in s['joints']}
        for i, n in enumerate(j2['nodes']):
            if 'mesh' in n and i not in bones and any(N2.get('name') == n.get('name') for k, N2 in enumerate(j2['nodes']) if k in bones):
                n['name'] = 'Avi' + n['name']
        size = write_glb(os.path.join(outdir, name), j2, b2)
        assert b'blendermcp' not in open(os.path.join(outdir, name), 'rb').read()
        total += size
        print('%-22s %7.0f KB' % (name, size / 1024))
    print('%-22s %7.0f KB  (source %0.f KB)' % ('all parts', total / 1024, os.path.getsize(src) / 1024))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
