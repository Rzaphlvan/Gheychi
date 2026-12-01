#!/bin/bash
# Backfill missing artifacts into ./maven-offline until the offline build passes.
export JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"
MIRRORS="https://repo.huaweicloud.com/repository/maven https://maven.aliyun.com/repository/google https://maven.aliyun.com/repository/central https://repo1.maven.org/maven2"

fetch() { # g a v file
  local dest="maven-offline/$1/$2/$3/$4"
  [ -f "$dest" ] && return 0
  mkdir -p "$(dirname "$dest")"
  for base in $MIRRORS; do
    curl -sfL --max-time 90 "$base/$1/$2/$3/$4" -o "$dest" && { echo "  fetched $4"; return 0; }
  done
  rm -f "$dest"
  echo "  MISS $4"
  return 1
}

for i in $(seq 1 10); do
  ./gradlew.bat :app:assembleDebug --offline --console=plain > build.log 2>&1
  if grep -q "BUILD SUCCESSFUL" build.log; then echo "ITERATION $i: BUILD SUCCESSFUL"; exit 0; fi
  echo "--- iteration $i ---"
  clean=$(tr -d '\r' < build.log)
  # 1) artifact-file misses: Could not find <file> (g:a:v)  |  Could not download <file> (g:a:v)
  echo "$clean" | grep -oE "Could (not find|not download) [^ ]+ \([^)]+\)" | sed -E 's/Could (not find|not download) ([^ ]+) \(([^)]+)\)/\3 \2/' | sort -u | while read gav file; do
    g=$(echo "$gav" | cut -d: -f1 | tr '.' '/'); a=$(echo "$gav" | cut -d: -f2); v=$(echo "$gav" | cut -d: -f3)
    fetch "$g" "$a" "$v" "$file"
  done
  # 2) module-level misses: Could not resolve group:artifact:version -> fetch full artifact set
  echo "$clean" | grep -oE "Could not resolve [a-zA-Z0-9._-]+:[a-zA-Z0-9._-]+:[^ ,)]+" | sed -E 's/^Could not resolve //; s/[.]$//' | sort -u | while read gav; do
    g=$(echo "$gav" | cut -d: -f1 | tr '.' '/'); a=$(echo "$gav" | cut -d: -f2); v=$(echo "$gav" | cut -d: -f3)
    for suffix in ".pom" ".module" ".jar" "-jdk8.jar" "-windows-x86_64.exe"; do
      fetch "$g" "$a" "$v" "$a-$v$suffix"
    done
  done
done
echo "GAVE UP after 10 iterations"; tail -25 build.log; exit 1
