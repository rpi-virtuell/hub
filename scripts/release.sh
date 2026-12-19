#!/bin/sh
# Builds the release archive that .ngit/release.yaml publishes (as in kanban-editor):
#   sh scripts/release.sh build 0.1.0   build the site, pack dist-release/reli-hub-0.1.0.tar.gz
#   sh scripts/release.sh smoke 0.1.0   unpack that archive and check what is in it
# Then, with the tag v<version> pushed:
#   ngit release publish <version> --tag v<version> [--channel dev]
set -eu
step="$1"
version="$2"
file="dist-release/reli-hub-$version.tar.gz"

case "$step" in
build)
	grep -q "\"version\": \"$version\"" package.json || {
		echo "package.json does not say \"version\": \"$version\"" >&2
		exit 1
	}
	pnpm build
	mkdir -p dist-release
	# reproducible: sorted, without owners, dates or gzip's timestamp
	tar --sort=name --owner=0 --group=0 --numeric-owner --mtime='UTC 2020-01-01' -C build -cf - . |
		gzip -n >"$file"
	sha256sum "$file"
	;;
smoke)
	dir="$(mktemp -d)"
	trap 'rm -rf "$dir"' EXIT
	tar -xzf "$file" -C "$dir"
	[ -f "$dir/index.html" ] || { echo "no index.html in the archive" >&2; exit 1; }
	[ -d "$dir/_app" ] || { echo "no _app folder in the archive" >&2; exit 1; }
	echo "smoke test passed: $file holds the site"
	;;
*)
	echo "usage: sh scripts/release.sh build|smoke <version>" >&2
	exit 2
	;;
esac
