"""Make a Cardinal Carol-oke song pack (.zip) for the game laptop.

Usage: python3 tools/make_song_pack.py songs.json out.zip
songs.json lists the songs in the pack.json format described in src/lib/songPack.js;
audio and .lrc paths are relative to songs.json. The pack is for private use on the
family's own laptop: never commit packs, audio or lyrics to this repo.
"""
import json, sys, zipfile, pathlib

src, out = pathlib.Path(sys.argv[1]), sys.argv[2]
spec = json.loads(src.read_text())
with zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as z:  # audio is already compressed
    songs, added = [], set()
    for s in spec['songs']:
        for key in ('vocal', 'inst', 'lrc'):
            if s.get(key):
                f = src.parent / s[key]
                if f.name not in added:
                    z.write(f, f.name)
                    added.add(f.name)
                s[key] = f.name
        songs.append(s)
    z.writestr('pack.json', json.dumps({'songs': songs}, indent=2))
print(f'Wrote {out} with {len(songs)} songs')
