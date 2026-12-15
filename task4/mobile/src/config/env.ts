// Replace PRODUCTION_API_URL with your deployed Render/Railway URL before building the release APK.
// For local Android emulator testing against localhost:5001, React Native uses 10.0.2.2:5001.
// For physical Android device testing over USB/Wi-Fi, set your Render HTTPS URL directly.
export const API_BASE_URL = __DEV__
  ? "http://10.0.2.2:5001/api"
  : "https://YOUR_TASK4_RENDER_APP.onrender.com/api";
