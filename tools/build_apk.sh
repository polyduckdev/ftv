set -e
cd /home/claude/tv/apk; S=../sdk; cp ../out/FTV.html assets/index.html
rm -rf b && mkdir -p b/gen b/cls b/dex; rmdir res/drawable res/xml 2>/dev/null || true
$S/aapt2 compile --dir res -o b/res.zip
$S/aapt2 link -o b/base.apk -I $S/android.jar --manifest AndroidManifest.xml -A assets --java b/gen --min-sdk-version 22 --target-sdk-version 34 b/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath $S/android.jar -d b/cls $(find src b/gen -name '*.java') 2>&1 | grep -v "warning\|^Note" || true
java -cp $S/r8-8.5.35.jar com.android.tools.r8.D8 --release --min-api 22 --lib $S/android.jar --output b/dex $(find b/cls -name '*.class')
cp b/base.apk b/u.apk; (cd b/dex && zip -q ../u.apk classes.dex)
python3 - <<'P'
# zipalign: unkomprimierte Einträge auf 4 Byte ausrichten
import zipfile
i=zipfile.ZipFile('b/u.apk');o=zipfile.ZipFile('b/a.apk','w')
for n in i.infolist():
  d=i.read(n);z=zipfile.ZipInfo(n.filename,(2026,1,1,0,0,0));z.compress_type=n.compress_type;z.external_attr=n.external_attr
  if z.compress_type==0:
    pos=o.fp.tell()+30+len(n.filename.encode());pad=(4-pos%4)%4
    if pad:z.extra=b'\0'*pad
  o.writestr(z,d,compress_type=z.compress_type,compresslevel=9 if z.compress_type else None)
o.close()
P
[ -f ../sdk/Sign.class ] || javac -cp $S/apksig-8.5.2.jar -d $S ../Sign.java
java -cp $S/apksig-8.5.2.jar:$S Sign ../key.p12 "$FTV_KEY_PASS" m b/a.apk ../out/FTV.apk
$S/aapt2 dump badging ../out/FTV.apk | head -30; ls -la ../out
