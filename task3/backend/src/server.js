require("dotenv").config();
const app = require("./app");

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`Task 3 API running at http://localhost:${PORT}`);
});
