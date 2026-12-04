# 🚀 EduCard Mobile - Quick Start Testing (Production Backend)

## ✅ Fixes Applied

1. ✅ **Metro Config Fixed** - No more `exclusionList` error
2. ✅ **Environment Files Updated** - Production backend configured
3. ✅ **Dependencies Fixed** - All build issues resolved

---

## 🎯 START HERE - Test with Production Backend

### Step 1: Start Metro Bundler (Terminal 1)

```bash
cd apps/mobile  # from the educard-clients repo root
pnpm start
```

**Keep this running!** You'll see:

```
Metro waiting on http://localhost:8081
```

---

### Step 2: Launch App (Terminal 2 - New Terminal)

```bash
cd apps/mobile  # from the educard-clients repo root

# Option A: Test with Production Backend (RECOMMENDED)
ENVFILE=.env.production pnpm android

# Option B: Test with Local Backend (if you have it running)
pnpm android
```

**What happens:**

- ✅ Builds the app (~2-3 min first time, <30s after)
- ✅ Installs on your device/emulator
- ✅ Launches automatically
- ✅ Hot reload enabled (edit code = instant update)

---

## 📱 Testing Devices

### Using Android Emulator (Easiest)

1. Open Android Studio
2. **Tools → Device Manager** → Start an emulator
3. Wait for it to fully boot
4. Run: `ENVFILE=.env.production pnpm android`

### Using Physical Phone

1. Enable **USB Debugging** on phone (Settings → About → Tap Build# 7 times → Developer Options → USB Debugging)
2. Connect via USB
3. Run: `adb devices` (should see your device)
4. Run: `ENVFILE=.env.production pnpm android`

---

## 🔧 Backend Connection

### API URL (Configured)

```
Production: https://educard-backend-api-272236662775.asia-south1.run.app/api
```

### ℹ️ No CORS changes needed for the native app

React Native's native networking does not enforce browser CORS, so the Django CORS settings do
not affect the Android/iOS app. (CORS only matters for browser clients such as the web app.)
The mobile app authenticates with JWT tokens, not cookies, so CSRF is not involved either.

---

## 🐛 Common Issues & Fixes

### ❌ "exclusionList is not a function"

**Status:** ✅ FIXED! Metro config updated.

### ❌ App can't connect to backend

**Fix:**

1. Verify API URL: `cat .env.production`
2. Test backend: `curl https://educard-backend-api-272236662775.asia-south1.run.app/api/`
3. Rebuild: `cd android && ./gradlew clean && cd .. && ENVFILE=.env.production pnpm android`

### ❌ Red screen: "Unable to load script"

**Fix:** Metro not running. Start it: `pnpm start`

### ❌ Device not found

**Fix:**

```bash
adb devices  # Should show your device
# If empty: check USB connection or restart adb
adb kill-server && adb start-server
```

---

## 🎨 Development Workflow

### Making Code Changes

1. Edit any `.tsx` or `.ts` file
2. **Save** (Cmd+S)
3. App **auto-reloads** (Fast Refresh)
4. No rebuild needed! 🎉

### When to Rebuild

Only rebuild when you:

- ✅ Change native code (android/)
- ✅ Add new native packages
- ✅ Change .env files
- ✅ First time setup

```bash
cd apps/mobile/android  # from the educard-clients repo root
./gradlew clean
cd ..
ENVFILE=.env.production pnpm android
```

### Dev Menu

**Open dev menu:**

- **Emulator:** Cmd+M (Mac) or Ctrl+M (Windows)
- **Physical Device:** Shake the phone

**Menu options:**

- Reload
- Debug JS Remotely
- Show Inspector
- etc.

---

## 📦 Build APK for Distribution

### Debug APK (Quick testing)

```bash
cd apps/mobile/android  # from the educard-clients repo root
./gradlew assembleDebug

# Output: app/build/outputs/apk/debug/app-debug.apk
```

### Release APK (Production)

```bash
cd apps/mobile/android  # from the educard-clients repo root
./gradlew assembleRelease

# Output: app/build/outputs/apk/release/app-release.apk
```

**Install APK:**

```bash
adb install -r app/build/outputs/apk/release/app-release.apk
```

---

## 📋 Quick Commands Cheat Sheet

```bash
# --- Essential Commands ---

# Start Metro (Terminal 1)
cd apps/mobile  # from the educard-clients repo root
pnpm start

# Run app with production backend (Terminal 2)
ENVFILE=.env.production pnpm android

# View logs
npx react-native log-android

# Check devices
adb devices

# --- Troubleshooting ---

# Clean and rebuild
cd android && ./gradlew clean && cd ..
ENVFILE=.env.production pnpm android

# Reset Metro cache
pnpm start --reset-cache

# Reverse ports (physical device)
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8000 tcp:8000

# --- Build APKs ---

# Debug APK
cd android && ./gradlew assembleDebug

# Release APK
cd android && ./gradlew assembleRelease
```

---

## 🎯 What's Next?

1. ✅ **Start Metro** - Terminal 1: `pnpm start`
2. ✅ **Launch App** - Terminal 2: `ENVFILE=.env.production pnpm android`
3. 🧪 **Test Features** - Login, navigation, API calls
4. 🐛 **Debug Issues** - Use troubleshooting section if needed

---

## 📚 Full Documentation

For detailed information, see:

- **Complete Testing Guide:** `/docs/MOBILE_TESTING_COMPLETE_GUIDE.md`
- **Android Setup Guide:** `/docs/MOBILE_ANDROID_LOCAL_TESTING_AND_APK.md`

---

**You're all set! 🎉 Start testing with the production backend.**
