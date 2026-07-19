import app from "./app";
import { checkDatabaseConnection } from "./config/database";
import { env } from "./config/env";


async function bootstrap() {
  try {
    if (env.db.host && env.db.user && env.db.name) {
      await checkDatabaseConnection();
      // eslint-disable-next-line no-console
      console.log("MySQL connected successfully");
    } else {
      // eslint-disable-next-line no-console
      console.warn("MySQL credentials are not set yet. Update backend/.env before DB operations.");
    }

    console.log("Starting backend server............");
    app.listen(env.port, () => {
      console.log(`Server running at port ${env.port}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to start backend:", error);
    process.exit(1);
  }
}

bootstrap();
