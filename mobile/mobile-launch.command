#!/bin/zsh
cd -- "$(dirname "$0")" || exit 1
if [[ ! -r S7X-Mobile.html || ! -r phone.py || ! -r qrencoder.py ]]; then
  echo '请先完整解压 S7X-Mobile-Mac.zip，再从解压后的文件夹中运行。'
  exit 1
fi
exec /usr/bin/python3 -Bu phone.py
