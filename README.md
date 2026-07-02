<p align="center">
  <img src="./assets/images/icon.png" width="120" height="120" alt="Remoop Logo" /><br>
  <strong>Stay on top of what matters</strong><br>
</p>

## ✨ Philosophy

Remoop is an offline-first tool focused on absolute privacy, high-fidelity design, and unwavering reliability. No accounts, no tracking, and zero cloud dependency. All data stays entirely on the device, delivering a buttery smooth, dark mode experience.

## 📸 Screenshots

<p align="center">
  <img src="./assets/screenshots/home.jpg" width="220" />
  &nbsp;&nbsp;&nbsp;
  <img src="./assets/screenshots/calendar.jpg" width="220" />
  &nbsp;&nbsp;&nbsp;
  <img src="./assets/screenshots/todo.jpg" width="220" />
</p>
<p align="center">
  <img src="./assets/screenshots/profile.jpg" width="220" />
  &nbsp;&nbsp;&nbsp;
  <img src="./assets/screenshots/reminder.jpg" width="220" />
</p>

## 🚀 Features

- **Smart Recurring**: Set it once, never forget again. Reminders pop at your preferred interval.
- **Clean Calendar**: Visualize your month and backdate entries with a single tap.
- **Privacy First**: No accounts, no tracking. Your data stays on your device's `AsyncStorage` sandbox.
- **Always Precise**: Nudge yourself at the perfect time with Morning, Noon, or Night presets.
- **True OLED Dark Mode**: Pure black (`#000000`) backgrounds designed to save battery and look stunning on modern Android and iOS displays.
- **Intelligent OS Notifications**: Uses a robust local scheduling engine (`expo-notifications`) with intelligent batching to bypass battery-saver background execution limits, ensuring you never miss a reminder.
- **Draggable Dashboard Grid**: Organize your workflow effortlessly with a tactile drag-and-drop interface powered by React Native Reanimated.
- **Dynamic Micro-Interactions**: Features a custom Confetti Burst system for task completion rewards, global animated Toasts, and `expo-haptics` integration on all primary interactions.
- **Smart Emoji Mapping**: Auto-assigns relevant emojis to your task cards based on title keywords.
- **Floating Pill Navigation**: A modern, translucent 'capsule' tab bar that maximizes screen real estate and follows modern design trends.

## 🛠️ Tech Stack

- **Framework:** React Native & Expo
- **Routing:** Expo Router (File-based navigation)
- **Persistence:** `@react-native-async-storage/async-storage`
- **Typography:** DM Sans (`@expo-google-fonts/dm-sans`)
- **Core Libraries:** `date-fns`, `expo-image-picker`, `expo-crypto`
- **Build System:** EAS Build for optimized production APKs/AABs.

## 📱 App Flow

1. **Onboarding:** Personalized profile setup to choose your display name, avatar, and custom Floating Action Button (FAB) accent color.
2. **The Dashboard:** A high-performance, virtualized `SectionList` intelligently grouping tasks into _Ongoing_ and _Upcoming_ categories. Intelligent fade logic optimizes the UI for heavy daily loads.
3. **Creation & Triggers:** Add a task, generate a native UUID, and instantly arm a batch of future OS triggers.

## 🏁 Getting Started

### Prerequisites

- Node.js
- `npm` or `yarn`
- Expo CLI

### Setup

```bash
git clone https://github.com/ayushjsgithub/remoop.git
cd remoop
npm install
```

### Running Locally

To run the local Expo development server:

```bash
npx expo start
```

Press `a` for Android, `i` for iOS, or scan the QR code with the Expo Go app.

**Advanced Native Testing:**

To bypass Expo Go limitations and thoroughly test native OS notification limits, compile a native development build directly to a connected device via ADB:

```bash
npx expo run:android
```

## 🔒 Security Model

- **No Authentication Pattern:** Opens directly to your local, offline data.
- **No Analytics:** Absolutely no data is sent to third-party endpoints.
- **Strict Permissions:** Remoop only requests the permissions it absolutely needs (e.g., `SCHEDULE_EXACT_ALARM`, and Gallery access for your local avatar).

## 📄 License

MIT
