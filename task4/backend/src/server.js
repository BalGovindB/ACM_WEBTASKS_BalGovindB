require("dotenv").config();
const app = require("./app");

const PORT = Number(process.env.PORT) || 5001;

app.listen(PORT, () => {
  console.log(`Task 4 Food Ordering API running at http://localhost:${PORT}`);
});
