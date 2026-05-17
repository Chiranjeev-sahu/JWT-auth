import { app } from "./app.js";
import { config } from "./config.js";
import { connectDb } from "./db.js";

const start = async () => {
  await connectDb();
  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
