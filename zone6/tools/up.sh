#!/bin/bash
# (re)start this worktree's page server and headless browser driver
cd "$(dirname "$0")/.."; export PORT=$(cat .port); mkdir -p shots .run
for f in .run/serve.pid .run/drive.pid; do [ -f $f ] && kill -TERM $(cat $f) 2>/dev/null; done; sleep 1
setsid node tools/serve.mjs >.run/serve.log 2>&1 & echo $! >.run/serve.pid
setsid node tools/drive.mjs >.run/drive.log 2>&1 & echo $! >.run/drive.pid
sleep 3; echo "up on $PORT"
