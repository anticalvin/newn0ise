#!/usr/bin/env python3
"""Static native integration contract; deliberately not an Xcode/device test."""
from pathlib import Path
import json, plistlib, re, struct, subprocess, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
ios=root/'ios'
project=(ios/'N0ise.xcodeproj/project.pbxproj').read_text()
ids=set(re.findall(r'^"([A-F0-9]{24})"\s*=\s*\{',project,re.M))
refs=set(re.findall(r'"([A-F0-9]{24})"',project))
assert refs <= ids, refs-ids
for name in ('Shell.swift','Editor.swift','Tools.swift','Info.plist','Assets.xcassets'):
    assert f'"path" = "{name}"' in project and (ios/name).exists(),name
assert project.count('"INFOPLIST_FILE" = "Info.plist"')==2
assert project.count('"ASSETCATALOG_COMPILER_APPICON_NAME" = "AppIcon"')==2
assert '"000000000000000000000301"' in project
scheme=ET.parse(ios/'N0ise.xcodeproj/xcshareddata/xcschemes/N0ise.xcscheme')
assert all(n.attrib['BlueprintIdentifier'] in ids for n in scheme.iter('BuildableReference'))
plist=plistlib.loads((ios/'Info.plist').read_bytes())
assert plist['WKAppBoundDomains']==['n0ise.art']
assert all(plist.get(k) for k in ('NSCameraUsageDescription','NSMicrophoneUsageDescription','NSPhotoLibraryAddUsageDescription'))
icon=ios/'Assets.xcassets/AppIcon.appiconset'
asset=json.loads((icon/'Contents.json').read_text())['images'][0]
png=(icon/asset['filename']).read_bytes()
assert png[:8]==b'\x89PNG\r\n\x1a\n'
assert struct.unpack('>II',png[16:24])==(1024,1024)
assert png[25]==2, 'iOS app icon should be opaque RGB'
tools=(ios/'Tools.swift').read_text()
routes=re.findall(r'page: "([^"]+)"',tools)
assert len(routes)==9
for route in routes:
    path=route.split('?')[0]
    subprocess.run(['git','cat-file','-e',f'HEAD:{path}'],cwd=root,check=True)
shell=(ios/'Shell.swift').read_text()
editor=(ios/'Editor.swift').read_text()
assert 'open.removeFirst()' not in shell
assert 'if open.count >= 3' in shell and 'pending = Pending(action: .replace' in shell
assert shell.count('open.removeAll')==1 and 'private func closeConfirmed' in shell
assert 'pending = Pending(action: .close' in shell and 'pending = Pending(action: .navigate' in shell
assert 'secondaryButton: .cancel { desk.pending = nil }' in shell
assert 'Unsaved edits may be lost.' in shell and 'confirmNavigation' in shell
assert 'url.port ?? 443' in editor and 'url.user == nil && url.password == nil' in editor
assert 'Self.trusted(action.sourceFrame) && Self.downloadURL(url)' in editor
assert 'response.isForMainFrame' in editor and 'Self.downloadURL(url)' in editor
assert '.prompt : .deny' in editor and '.grant' not in editor
assert 'frame.securityOrigin.port == 0 || frame.securityOrigin.port == 443' in editor
assert editor.count('guard Self.trusted(frame) else')==3
print(f'PASS: {len(ids)} PBX objects, {len(routes)} routes, scheme and icon, origin/capture/download/dialog and explicit discard contracts')
