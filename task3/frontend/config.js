// Update PRODUCTION_API_URL after deploying task3/backend to Render.
(function initConfig() {
  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:";

  const LOCAL_API_URL = "http://localhost:5000/api";
  const PRODUCTION_API_URL = "https://acm-webtasks-balgovindb-1.onrender.com/api";

  window.APP_CONFIG = {
    API_BASE_URL: isLocal ? LOCAL_API_URL : PRODUCTION_API_URL,
  };
})();
