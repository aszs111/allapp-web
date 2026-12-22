#!/usr/bin/env bash
# trial/build.sh in.apk config.json out.apk
set -euo pipefail
IN=$1; CFG=$2; OUT=$3; W=$(mktemp -d); HERE=$(cd "$(dirname "$0")" && pwd)
BT=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1); JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-6]/android.jar | sort -V | tail -1)
V=${ARSCLIB:-1.3.8}
curl -fsSL -o "$W/arsc.jar" "https://repo1.maven.org/maven2/io/github/reandroid/ARSCLib/$V/ARSCLib-$V.jar"
mkdir "$W/c"; javac -nowarn -source 8 -target 8 -encoding UTF-8 -cp "$JAR" -d "$W/c" "$HERE"/src/allapp/trial/*.java
"$BT/d8" --release --min-api 21 --lib "$JAR" --output "$W" $(find "$W/c" -name '*.class')
javac -encoding UTF-8 -cp "$W/arsc.jar" -d "$W" "$HERE/Patch.java"
java -cp "$W/arsc.jar:$W" Patch "$IN" "$W/p.apk" "$W/classes.dex" "$CFG" "$HERE/../site/markazi.ttf"
"$BT/zipalign" -f -P 16 4 "$W/p.apk" "$W/a.apk"
keytool -genkeypair -keystore "$W/k.jks" -storepass trialkey -alias t -keyalg RSA -keysize 2048 -validity 9000 -dname "CN=trial" 2>/dev/null
"$BT/apksigner" sign --ks "$W/k.jks" --ks-pass pass:trialkey --out "$OUT" "$W/a.apk"
"$BT/apksigner" verify "$OUT"; rm -rf "$W"
