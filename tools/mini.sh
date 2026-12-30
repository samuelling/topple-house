#!/bin/bash
# Topple House on the Mac mini: build, test, put it on the phone, send it to App Store Connect.
# The mini's build runner calls this for any task that starts with th-  (see README, "The iPhone app").
cd "$(dirname "$0")/.." || exit 1
R=../GoldInfinityApp/.runner; BID=com.samuelling.topplehouse; mkdir -p .build
PROJ=(-project ios/ToppleHouse.xcodeproj -scheme ToppleHouse -derivedDataPath .build/dd)
sim() { xcrun simctl list devices available | grep -E "^ +$1 \(" | head -1 | grep -oE "[0-9A-F-]{36}"; }
bg() { ( "$@"; echo "exit $?" ) > .build/bg.log 2>&1 & echo "started in the background: .build/bg.log"; }
case "$1" in
  th-build-sim) xcodebuild "${PROJ[@]}" -destination 'generic/platform=iOS Simulator' -quiet build ;;
  th-test)      # play it in the iPhone 18 Pro simulator with real touches; pictures land in .build/shots
    rm -rf .build/play.xcresult .build/shots
    bg bash -c 'xcodebuild '"$(printf '%q ' "${PROJ[@]}")"' -destination "id='"$(sim 'iPhone 18 Pro')"'" -resultBundlePath .build/play.xcresult test; r=$?; xcrun xcresulttool export attachments --path .build/play.xcresult --output-path .build/shots; exit $r' ;;
  th-sim)       # open the last simulator build with the arguments in .build/args (one per line); log in .build/console.log, pictures in .build/sim-*.png
    id=$(sim "$(cat .build/sim_kind 2>/dev/null || echo 'iPhone 18 Pro')"); echo "sim $id"; [ -n "$id" ] || exit 1
    xcrun simctl boot "$id" 2>/dev/null; xcrun simctl bootstatus "$id" -b >/dev/null
    [ -f .build/uninstall ] && xcrun simctl uninstall "$id" $BID      # a true first launch: no caches, no save
    xcrun simctl install "$id" .build/dd/Build/Products/Debug-iphonesimulator/ToppleHouse.app || exit 1
    a=(); while IFS= read -r l || [ -n "$l" ]; do a+=("$l"); done < .build/args; rm -f .build/sim-*.png
    ( xcrun simctl launch --console --terminate-running-process "$id" $BID "${a[@]}" > .build/console.log 2>&1 & )
    for s in $(cat .build/when 2>/dev/null || echo 4 8 8); do sleep $s; n=$((${n:-0}+1)); xcrun simctl io "$id" screenshot .build/sim-$n.png >/dev/null 2>&1; done
    xcrun simctl terminate "$id" $BID; cut -c1-1500 .build/console.log | tail -40 ;;
  th-sim-off)   xcrun simctl shutdown "$(sim 'iPhone 18 Pro')"; sleep 3 ;;
  th-build-phone) xcodebuild "${PROJ[@]}" -configuration Release -destination 'generic/platform=iOS' -allowProvisioningUpdates -quiet build ;;
  th-phone)     # put it on Sam's iPhone and open it
    d=$(cat "$R/device_id")
    xcrun devicectl device install app --device "$d" .build/dd/Build/Products/Release-iphoneos/ToppleHouse.app && xcrun devicectl device process launch --device "$d" $BID ;;
  th-phone-put) # put it on Sam's iPhone without opening it
    xcrun devicectl device install app --device "$(cat "$R/device_id")" .build/dd/Build/Products/Release-iphoneos/ToppleHouse.app ;;
  th-archive)   bg xcodebuild "${PROJ[@]}" -configuration Release -destination 'generic/platform=iOS' -archivePath .build/ToppleHouse.xcarchive -allowProvisioningUpdates archive ;;
  th-upload)    # sends the archive to App Store Connect; the app record must exist there first
    cat > .build/export.plist <<'PL'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>Y4HDFDP479</string>
<key>signingStyle</key><string>automatic</string>
<key>uploadSymbols</key><true/>
<key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PL
    bg xcodebuild -exportArchive -archivePath .build/ToppleHouse.xcarchive -exportOptionsPlist .build/export.plist -exportPath .build/export -allowProvisioningUpdates ;;
  *) echo "unknown task: $1"; exit 2 ;;
esac
