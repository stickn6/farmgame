# Publishing Sunny Acres on Google Play and the App Store

The game is wrapped as a native app with [Capacitor](https://capacitorjs.com). The same web code runs inside a native shell, in two projects:
- `android/` is an Android Studio project;
- `ios/` is an Xcode project.

Everything below is done on your Mac. You don't need an iPhone: Xcode's iOS Simulator is enough to test and to take the App Store screenshots.

Store listing text (descriptions, keywords and the privacy policy) is in [STORE_LISTING.md](STORE_LISTING.md).

---

## 0. One-time setup on the Mac

1. **Node.js 22 or newer**, from nodejs.org or `brew install node`.
2. **Xcode**, the latest version from the Mac App Store. Open it once and let it install its components. The iOS Simulator comes with it.
3. **Android Studio**, from developer.android.com/studio. On first launch, let the setup wizard install the Android SDK.
4. In this folder, run:

```bash
npm install
```

### Before your first upload: pick your app ID

The app ID is currently `com.sunnyacres.farm`. Stores never let you change it after the first upload. If you own a website, the usual form is your domain reversed, e.g. `com.yoursite.sunnyacres`.

To change it, edit these three places:
- `capacitor.config.json` → `appId`;
- `android/app/build.gradle` → `applicationId`;
- Xcode → *App* target → *Signing & Capabilities* → *Bundle Identifier*.

Both stores also need the app's **name** to be free. If "Sunny Acres" is taken, pick another, e.g. "Sunny Acres Farm", and change:
- `capacitor.config.json` → `appName`;
- `android/app/src/main/res/values/strings.xml`;
- Xcode → *General* → *Display Name*.

## 1. Every time you change the game

```bash
npm run app:build
```

This builds the web game into `dist/` and copies it into both native projects. Then:

```bash
npm run app:android
```

```bash
npm run app:ios
```

Those two commands build, sync and open Android Studio or Xcode.

**Bump the version for every store upload:**
- **Android:** `android/app/build.gradle` → `versionCode` (a whole number that must go up: 1, 2, 3, …) and `versionName` (what players see, e.g. `1.0.1`).
- **iOS:** Xcode → *App* target → *General* → *Version* (e.g. `1.0.1`) and *Build* (a number that goes up: 1, 2, 3, …).

**New icon:** edit `assets/make-art.cjs`, or replace the PNGs in `assets/`, then run:

```bash
node assets/make-art.cjs && npm run app:icons
```

---

## 2. Android → Google Play

### Test it

1. Run `npm run app:android`.
2. In Android Studio, open *Device Manager* and create a virtual device, e.g. a Pixel.
3. Press ▶ Run.

If you have an Android phone, you can also turn on USB debugging and run it on the phone.

### Create your upload key (once — keep it safe!)

Google re-signs your app for players (Play App Signing). You sign each upload with your own **upload key**. If you lose it, Google support can reset it, but it's a hassle. So back up the `.jks` file and the passwords somewhere safe, outside this repository.

Create the key:

```bash
"/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool" -genkeypair -v -keystore ~/sunny-acres-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties`. It is git-ignored, so never commit it.

```
storeFile=/Users/YOU/sunny-acres-upload.jks
storePassword=the password you chose
keyAlias=upload
keyPassword=the password you chose
```

### Build the release bundle

```bash
npm run app:build
```

```bash
cd android && ./gradlew bundleRelease
```

The file to upload is `android/app/build/outputs/bundle/release/app-release.aab`. In Android Studio you can do the same with *Build → Generate Signed App Bundle*.

### Publish

1. **Create a developer account.** Go to play.google.com/console. It costs a one-time $25 and Google verifies your identity.
2. **Create the app:** *Create app*, then choose *Game* and *Free* or *Paid*. A free app can never be switched to paid later; a paid app needs a payments profile.
3. **Fill in *App content*.** The answers are in STORE_LISTING.md:
   - **Privacy policy URL:** host the policy text on your website.
   - **Data safety:** the app collects no data and shares none.
   - **Ads:** no ads.
   - **Content rating questionnaire:** it should come out as Everyone / PEGI 3.
   - **Target audience.** If you include children under 13, Google's Families rules apply. The game has no ads, accounts or data collection, so it fits, but you must say so honestly.
4. **Store listing:** add the short and full description, the 512×512 icon (`assets/store/play-icon-512.png`), the 1024×500 feature graphic (`assets/store/feature-graphic-1024x500.png`), and at least 2 phone screenshots.
5. **Upload the `.aab`.** Start in *Testing → Internal testing* to try it yourself.
6. **Run the closed test.** New personal developer accounts must run a closed test before production. Currently that means at least 12 testers opted in for 14 days in a row; Play Console shows the exact rule for your account. Friends and family with Android phones work fine. After that, apply for production access and release.

---

## 3. iOS → App Store (no iPhone needed)

### Test it in the Simulator

1. Run `npm run app:ios`.
2. The first time, Xcode downloads Capacitor's Swift packages (needs internet). Wait for "Resolving packages" to finish.
3. Pick an iPhone simulator at the top, e.g. the largest *Pro Max*, and press ▶.

The game runs fully in the Simulator, including WebGL. Speed in the Simulator is not the same as on a real phone.

### Developer account and signing

1. **Join the Apple Developer Program** at developer.apple.com/programs. It costs $99/year, and you can enroll from your Mac. Your Mac also works as the trusted device for two-factor sign-in.
2. **Set up signing.** In Xcode, select the *App* target → *Signing & Capabilities*:
   - tick *Automatically manage signing*;
   - choose your Team;
   - set the Bundle Identifier (see §0).
3. **Create the app record.** In App Store Connect (appstoreconnect.apple.com) → *Apps* → *+ New App*, with the same bundle ID and name.

### Upload a build

1. In Xcode, set the run destination to **Any iOS Device (arm64)**.
2. Choose *Product → Archive*.
3. When the Organizer opens, choose *Distribute App → App Store Connect → Upload*.

The app already declares that it uses no non-exempt encryption, so there is no export-compliance question. It also ships a privacy manifest (`ios/App/App/PrivacyInfo.xcprivacy`).

### Screenshots without an iPhone

Run the game in the Simulator and press ⌘S to save a screenshot to the desktop. App Store Connect needs:
- **6.9-inch iPhone**, the largest *Pro Max* simulator, about 1320×2868;
- **13-inch iPad**, the *iPad Pro 13-inch* simulator, because the app also runs on iPad.

If you'd rather not support iPad, untick iPad in Xcode → *General* → *Supported Destinations* before uploading. You then need iPhone screenshots only.

### Test on real phones before release (optional but recommended)

App Store Connect → *TestFlight*. Add friends who have iPhones as external testers by email. They install the free TestFlight app and play your build. The first external build gets a short beta review.

### Submit

In App Store Connect, fill in:
- description, keywords, support URL and privacy policy URL (from STORE_LISTING.md);
- age rating: answer "no" to everything, which should give the lowest rating;
- App Privacy: **Data Not Collected**;
- price: free or paid. For paid, first accept the Paid Apps agreement and add banking and tax details under *Business*.

Then pick your uploaded build and choose *Submit for Review*. Review usually takes a day or two.

---

## What the phone apps add over the web version

- **Offline:** the Fredoka font is bundled and nothing is loaded from the internet.
- **Safer saves:** the farm is saved in the web view and mirrored to native app storage. If iOS clears web data when the phone is low on space, the farm comes back on the next launch. Android's automatic backup also covers the native copy.
- **Android back button:** it closes the open window, panel, view pad or tool, the way Esc does. With nothing open, it sends the app to the background.
- **Backgrounding:** the farm is saved and the music stops when you leave the app. The music resumes on return (after your first tap on iOS).
- **Screen:** full screen without the clock bar; notches and rounded corners are respected. Portrait and landscape both work.
- **Splash and icon:** a splash screen shows while the 3D farm loads, plus the icon in all sizes.

## Files

| Path | What |
|---|---|
| `capacitor.config.json` | app ID, name, splash settings |
| `src/native.js` | the phone glue: save mirroring, back button, pause/resume, splash, status bar (no-op in a browser) |
| `android/` | Android Studio project (release signing reads `android/keystore.properties`) |
| `ios/` | Xcode project (Swift Package Manager; no CocoaPods needed) |
| `assets/` | icon and splash source art, `store/` (Play icon and feature graphic), and `make-art.cjs` that draws them all |
