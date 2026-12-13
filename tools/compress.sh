#!/bin/sh
set -eu
for model in public/models/*.glb; do
  case "$model" in
    public/models/fdi*|public/models/*Arch*) continue ;;
  esac
  node_modules/.bin/gltfpack -i "$model" -o "$model.tmp.glb" -kn -vpf -vp 12 -si 0.30 -cc
  mv "$model.tmp.glb" "$model"
done
