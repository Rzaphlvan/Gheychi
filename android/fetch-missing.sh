#!/bin/bash
export JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"
for i in $(seq 1 8); do
  ./gradlew.bat :app:assembleDebug --offline --console=plain > build.log 2>&1
  if grep -q "BUILD SUCCESSFUL" build.log; then echo "ITERATION $i: BUILD SUCCESSFUL"; exit 0; fi
  echo "--- iteration $i: backfilling missing artifacts ---"
  grep -oE "Could not find [^ ]+ \([^)]+\)" build.log | sed -E 's/Could not find ([^ ]+) \(([^)]+)\)/\2 \1/' | sort -u | while read gav file; do
    g=$(echo "$gav" | cut -d: -f1 | tr '.' '/')
    a=$(echo "$gav" | cut -d: -f2)
    v=$(echo "$gav" | cut -d: -f3)
    dest="maven-offline/$g/$a/$v/$file"
    if [ -f "$dest" ]; then continue; fi
    mkdir -p "$(dirname "$dest")"
    for base in "https://repo.huaweicloud.com/repository/maven" "https://maven.aliyun.com/repository/google" "https://maven.aliyun.com/repository/central" "https://repo1.maven.org/maven2"; do
      if curl -sfL --max-time 60 "$base/$g/$a/$v/$file" -o "$dest"; then echo "  fetched $file"; break; fi
    done
  done
done
echo "GAVE UP after 8 iterations"; tail -20 build.log; exit 1
