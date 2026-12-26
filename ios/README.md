# n0ise on iPhone: developer preview
A small SwiftUI app around the phone site: a native home screen, and Studio, Effects, 3D, Camera, Lab, Board, Library, Character and Nodes in `WKWebView`. Core, the room and the games are not in it. It opens the hosted n0ise.art pages. It is not a bundled offline copy, a native GPU rewrite or an App Store submission. No package, Pod, account token or signing key is included.

**Run on Mac:** Install Xcode with an iOS simulator runtime and open it once so it can finish its own setup. Run `open ios/N0ise.xcodeproj`, select scheme **N0ise**, choose an iPhone simulator on iOS 16 or later and press ⌘R. For a real phone, enable Developer Mode if asked, choose it as destination, and in **N0ise target → Signing & Capabilities** select your own Team and a unique bundle identifier. Keep signing changes local. Build check: `xcodebuild -project ios/N0ise.xcodeproj -scheme N0ise -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build`.

| File | What it does |
|---|---|
| `Shell.swift` | Home screen, Arrange (reorder, hide), the bar over a tool |
| `Tools.swift` | The list of tools and which address belongs to which. Add a tool here |
| `Editor.swift` | One open tool: links, saving files, dialogs, camera |

**Behaviour**
- Up to three tools stay open, so switching keeps the canvas. Opening a fourth closes the one used longest ago; the site's own autosave is what remains.
- A link to another tool opens it natively. A link to the room, Core, a game or the hub goes to the home screen. Other sites open in Safari, only on a tap.
- Saved files (including blob downloads) open the iOS share sheet: Files, Photos, AirDrop or another app.
- Pages' alert, confirm and prompt boxes are shown natively. Without this WebKit answers "no" silently.
- Camera and microphone are granted only to n0ise.art's own page; iOS asks the person first.
- Top-level pages stay on the exact HTTPS origin in `Editor.home`. Textures and libraries from other hosts still load, so this is not a sandbox. `WKAppBoundDomains` is set so that the site's service worker can run.

**Checked:** all three Swift files compile against the iOS simulator SDK (deployment target iOS 16).
**Not checked yet:** running in a simulator or on a phone. Try there: save a PNG, a video, a GLB and a ZIP; file and photo pickers; camera and microphone; rotation and the keyboard; safe areas; coming back to a tool; airplane mode after a first visit; memory with three tools open.
**Before a release:** device testing, accessibility pass, privacy review, signing and store material.
