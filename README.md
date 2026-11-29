# leltube (personal use)

## Build the IPA (no Mac needed)
1. Create a GitHub repository.
2. Upload everything in this folder, including the hidden `.github` folder
   (`git add -A && git commit -m init && git push` is the reliable way).
3. Open the Actions tab, then "Build IPA". Run it if it hasn't started.
4. Download the `leltube-ipa` artifact and unzip it to get `leltube.ipa` (unsigned).

## Install
Sign and install with SideStore, AltStore or Sideloadly. With a free Apple ID
the app has to be refreshed every 7 days.

## Test on the phone
- Play a video, lock the screen: audio should continue.
- Lock screen should show previous / next, not 10s skip.
- Connect to the car: control it from CarPlay's Now Playing screen.

## Limits
- No CarPlay browsing screen or app icon of its own: that needs an Apple-granted
  CarPlay audio entitlement. Choose videos on the phone.
- Google may refuse sign-in inside an embedded web view.
- Background play and ad blocking depend on how WebKit and YouTube behave and
  can break after updates. Most fixes go in `Sources/inject.js`.
- Blocking ads is against YouTube's terms of service.

## SponsorBlock
Segment data from https://sponsor.ajay.app (CC BY-NC-SA 4.0). Video IDs are sent to that server.
