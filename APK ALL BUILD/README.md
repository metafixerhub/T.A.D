# Mobile App Build & Release Package (`APK ALL BUILD`)

Welcome to the official release repository for **APK ALL BUILD**.

## 📱 Features Included
1. **Welcome & Onboarding Flow**: Purple & White modern mobile prototype screens with smooth transitions and pagination indicators.
2. **Login Screen**: Interactive sign-in page with email/password inputs, remember me, and forgot password.
3. **Seamless Navigation**: Tap "Get Started" to transition from the onboarding walkthrough directly into the login interface.
4. **Android Build (v2.0.0)**: Native Android project configuration that wraps the app UI and builds a real installable `.apk`.

---

## 🛠️ Building the APK (Android Studio)

The `android/` folder contains a complete Android Studio project that loads the app UI (`DemoApp.html`) in a WebView.

1. Open **Android Studio** → **File → Open** → select the `APK ALL BUILD/android` folder.
2. Let Gradle sync complete (download SDK components if prompted).
3. Click **Run ▶** to launch on an emulator/device, or **Build → Build Bundle(s)/APK(s) → Build APK(s)**.
4. The APK will be at:
   `APK ALL BUILD/android/app/build/outputs/apk/release/app-release.apk`

---

## 🚀 GitHub Automated Releases

Pushing a version tag (e.g. `v2.0.0`, `v2.0.1`) automatically builds the release APK via GitHub Actions and publishes it to:

**Releases:** https://github.com/metafixerhub/T.A.D/releases

Create a new release tag with:
```bash
git tag -a v2.0.1 -m "Release v2.0.1"
git push origin v2.0.1
```

---

## 📂 Repository Layout

```
APK ALL BUILD/
├── WelcomeApp.jsx        # React welcome/onboarding screen
├── login.css             # Login screen styles
├── LoginApp.jsx          # React login screen
├── DemoApp.html          # Standalone runnable web demo (Welcome + Login)
├── android/              # Android Studio project (WebView wrapper)
│   ├── app/
│   │   ├── build.gradle
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── assets/www/DemoApp.html
│   │       └── java/com/haitad/app/MainActivity.java
│   └── settings.gradle
└── README.md
```
