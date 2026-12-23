# Releasing to the App Store

One-time setup (about 30 minutes plus Apple's approval wait):

1. Join the Apple Developer Program ($99/yr) at developer.apple.com with your Apple ID. Approval can take a day or two.
2. Create an Expo account at expo.dev (free) and install the CLI: `npm i -g eas-cli && eas login`.
3. Link this project: `eas init` (creates the project id in app.json).

Each release:

```bash
eas build --platform ios --profile production
```
First run asks you to sign in to Apple and creates certificates and the App Store Connect app record for `com.sudhirb.outlasted` automatically. Say yes to everything. The home screen widget has its own app ID and signing profile (`com.sudhirb.outlasted.widget`), and shares the certificate.

If it stops with `request to https://api.expo.dev/graphql failed, reason:` and nothing after it, the connection is slow and Node is giving up after a quarter of a second. Put this in front of the command:

```bash
NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000 eas build --platform ios --profile production
```

```bash
eas submit --platform ios --latest
```
Uploads the build to App Store Connect.

Then in appstoreconnect.apple.com:

1. Open the app and fill in the listing. Every field is drafted in `LISTING.md`; the privacy policy is `PRIVACY.md` and its GitHub URL is what goes in the form.
2. Screenshots: run the app in the iPhone 17 Pro Max Simulator and take screenshots with Cmd+S. You need the 6.9" size only.
3. App Privacy: choose "Data not collected".
4. Age rating: fill the questionnaire, everything "None". It's a 4+ app.
5. Pick the build, submit for review. Reviews usually come back within a day or two.

The reviewer notes are in `LISTING.md` too.

## Getting it on his phone before review finishes

After approval he installs from the App Store like any app. If you want it on his phone sooner, TestFlight works: in App Store Connect, TestFlight tab, add his email as an external tester. He installs the TestFlight app and accepts the invite. TestFlight builds expire after 90 days, so the App Store listing is the proper home.

## Android

Testers install from the Play Store through the closed test, which the Play Console (personal account "sud") calls "Alpha". They're the "Family" email list, by Google account. They join at https://play.google.com/apps/testing/com.sudhirb.outlasted, then install from the Play Store; updates arrive like any other app's. Google wants 12 people in the closed test for 14 days in a row before the app can go public.

The internal test (https://play.google.com/apps/internaltest/4700622015099502176) goes out in minutes, without review, so it's for trying a build on your own phone first.

Each release:

```bash
eas build --platform android --profile production
```
EAS bumps the version code itself. Download the `.aab` from the build page, then in Play Console: Outlasted → Test and release → Testing → Internal testing → Create new release, drop the file in, Next, Save and publish. (`eas submit --platform android --latest` can do this step once a Google service account key is set up in EAS.)

Expo's free queue can take two hours. The same build runs on the Mac in about 15 minutes, signed with the same upload key, if there's 10 GB or so of free disk:

```bash
ANDROID_HOME=~/Library/Android/sdk JAVA_HOME=$(/usr/libexec/java_home) eas build --platform android --profile production --local --output ~/Downloads/outlasted.aab
```

To try it on your phone, open the internal test's link as the Google account the phone's Play Store uses, accept, then update Outlasted in the Play Store. It can take 10 minutes to show up. A Google account can only be in one of the two tests, so this takes yours out of the closed one. Afterwards, leave the internal test on the same page and join the closed one again. The app stays on the phone, with its list.

Then the closed test, which Google reviews: add the same bundle there from the library (Closed testing → Alpha → Create new release → Add from library), then Publishing overview → Submit for review.

To try the exact store build on a phone first, turn the `.aab` into an APK with [bundletool](https://github.com/google/bundletool/releases) and install it over USB:

```bash
java -jar bundletool.jar build-apks --bundle=outlasted.aab --output=outlasted.apks --mode=universal --ks=$HOME/.android/debug.keystore --ks-pass=pass:android --ks-key-alias=androiddebugkey --key-pass=pass:android
unzip -o outlasted.apks universal.apk && adb install -r universal.apk
```

Play re-signs builds with its own key (EAS's key is the upload key), so a phone that has a sideloaded build must uninstall it before installing from Play.

For a quick sideloaded build without the Play Store:

```bash
eas build --platform android --profile preview
```
The build page gives an APK download link that expires after two weeks; the installed app keeps working.

To look at it in the iPhone Simulator, the same profile makes a Simulator build:

```bash
eas build --platform ios --profile preview
```

## The iPhone widget

The widget is a separate small program with its own bundle id, `com.sudhirb.outlasted.widget`, in `targets/widget/`. `@bacons/apple-targets` adds it to the Xcode project when Expo generates it, and EAS signs it with a profile of its own. Android's widget is part of the app, in `modules/outlasted-native/`.

## Updating the people list

```bash
node scripts/gather-people.mjs
node scripts/extend-people.mjs
```
The first downloads from Wikidata and Wikipedia into `.cache/`. From nothing it takes a little over an hour, because Wikipedia limits how fast it can be read, and it carries on where it left off if it stops. Delete a file from `.cache/` to download that part again. The second takes a few seconds and writes `src/data/people.json`, which people browse, and `src/data/more.json`, which only a search finds.

- It never drops anyone who has shipped, so nobody loses a person they picked. Don't use `fetch-people.mjs`, which made the first list and starts again from nothing.
- Read every line that starts with `CHECK`. Those are people who may still be alive.
- Anything the sources get wrong is put right by hand in `scripts/lib/by-hand.mjs`.

Commit the JSON and rebuild.
