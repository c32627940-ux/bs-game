#!/bin/bash
cd "$(dirname "$0")/.."; for f in .run/serve.pid .run/drive.pid; do [ -f $f ] && kill -TERM $(cat $f) 2>/dev/null; done
