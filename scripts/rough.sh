#!/bin/sh
set -eu
frames=data/checks/068/frames
test -s "$frames/0910.jpg"
ffmpeg -v error -xerror -n -framerate 30 -start_number 0 -i "$frames/%04d.jpg" \
  -i public/assets/radio.mp3 -filter_complex "
  [0:v]split=3[fly][contact][map];
  [fly]trim=end_frame=909,setpts=PTS-STARTPTS,
    drawtext=fontfile=/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf:text='Real lunar terrain. Real Apollo 11 voices. Can you land it?':fontsize=52:fontcolor=0xffe6bc:x=(w-text_w)/2:y=22:enable='lt(n,87)'[action];
  [contact]trim=start_frame=909:end_frame=910,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=149[hold];
  [map]trim=start_frame=910:end_frame=911,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=158[results];
  [action][hold][results]concat=n=3:v=1:a=0,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];
  [1:a]aresample=48000,asplit=6[a][b][c][d][e][f];
  [a]atrim=41.5:49,asetpts=PTS-STARTPTS[s1];
  [b]atrim=52:57.8,asetpts=PTS-STARTPTS[s2];
  [c]atrim=146:150.5,asetpts=PTS-STARTPTS[s3];
  [d]atrim=174:182.753333,asetpts=PTS-STARTPTS[s4];
  [e]atrim=183:186.746667,asetpts=PTS-STARTPTS[s5];
  [f]atrim=201.5:210.8,asetpts=PTS-STARTPTS[s6];
  [s1][s2][s3][s4][s5][s6]concat=n=6:v=0:a=1,apad=pad_dur=1[radio]" \
  -map '[v]' -map '[radio]' -c:v libx264 -preset fast -crf 17 -r 30 -color_range tv \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:a aac -b:a 128k \
  -movflags +faststart -metadata title="Contact Light • Apollo 11 — The Final Descent" \
  -metadata comment="LROC NASA/GSFC/ASU • LOLA NASA/GSFC/MIT • Radio NASA via DVIDS 32156 • Simulated flight" \
  data/raw/contact-light-rough.mp4
