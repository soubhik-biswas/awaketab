# AwakeTab reviewer instructions

Product: AwakeTab — Keep your screen awake. Minimum Chrome: 116.

Every feature is free and needs no account, licence, website login or payment.

## Core flow

1. Install the package and pin the AwakeTab toolbar icon. No tab opens on install.
2. Open the popup. It reads "Not keeping awake", with 1h picked. Click "Keep awake · 1 h": the status becomes "Awake · 60 min" after Chrome accepts `chrome.power.requestKeepAwake('display')`, and the toolbar badge shows the minutes left on a green badge.
3. Switch tabs or bring another app to the front: the display stays awake. Reopen the popup and click Pause: the badge shows an amber II and the keep-awake is released. Resume asks again; Stop ends the session and clears the badge.
4. Pick "No end": the badge shows ∞. Alt+Shift+A starts or stops from any tab; Chrome's extension shortcut settings can change it.
5. When a timed session ends, the keep-awake is released. It is silent unless a chime is chosen in Options (step 6); a chosen chime plays from an offscreen document.
6. Open Options (right-click the icon → Options). Turn "Show time left on the icon" off: the badge reads ON instead of minutes. "Chime" offers Two notes, Bell and Off (the default). "Let go when the tab is hidden" pauses the session while its tab is not on screen and resumes it when you come back; the popup then offers "Go to the tab".
7. To try auto-wake: open Options, type the address of an https site under "Add a site" and click "Add site". You can also click the AwakeTab icon on a site first (this grants activeTab for that tab), then choose "Add the site you were just on" in Options. Chrome asks for access to that one site. Reloading that site starts a session; closing its last tab stops it.

## Limits and permissions

`power`, `alarms`, `storage`, `offscreen` and `activeTab` are required. Optional HTTPS host access is requested one chosen site at a time; no site is granted on installation. The extension never reads page content and does not simulate keyboard or mouse activity.

The extension works only while Chrome runs. It cannot override a deliberately locked device, a closed laptop lid or an enterprise or OS power policy; when Chrome refuses, the popup says "Not awake · the browser said no" and offers "Try again", the badge shows a red !, and "See the fix" opens the help page.

Public privacy policy: https://awaketab.com/privacy#extension

Help: https://awaketab.com/help
