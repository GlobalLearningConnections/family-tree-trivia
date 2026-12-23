#!/bin/sh
# Turns a clip of Orion on plain green into one the game can lay over any picture: the top
# half is his colours, the bottom half is his outline in white (src/components/Orion3d.jsx
# puts them back together). No sound: his voice is the game's own recording.
#   key.sh in.mp4 out.mp4 [size]
S=${3:-720}
ffmpeg -v error -y -i "$1" -an -filter_complex "[0:v]scale=-2:$S:flags=lanczos,format=yuva444p,chromakey=0x03B746:0.115:0.07,format=gbrap,despill=type=green:mix=1:expand=0,split[a][b];[a]premultiply=inplace=1,format=yuv444p[c];[b]alphaextract,format=yuv444p[m];[c][m]vstack,format=yuv420p" -c:v libx264 -preset slow -crf 21 -g 24 -movflags +faststart "$2"
