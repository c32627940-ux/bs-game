#!/bin/bash
# run a JS file (async function body) in the driver: page, shot, open, logs available
cd "$(dirname "$0")/.."; P=$(( $(cat .port) + 1 ))
curl -s -m 590 --noproxy '*' --data-binary @$1 http://localhost:$P/
