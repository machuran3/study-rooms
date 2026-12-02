import "dotenv/config";
import { BUSINESS_RULES } from "../core/domain/BusinessRules.js";
import { buildApplication, loadConfigFromEnv } from "./container.js";

async function main() {
  const config = loadConfigFromEnv();
  const { app } = await buildApplication(config);

  app.listen(config.port, () => {
    console.log(`=======================================================`);
    console.log(` Sistema de Reservas de Salas de Estudio`);
    console.log(` Autor: ${BUSINESS_RULES.AUTHOR_NAME} (CI: ${BUSINESS_RULES.STUDENT_ID})`);
    console.log(
      ` Horario: ${String(BUSINESS_RULES.OPENING_HOUR).padStart(2, "0")}:00 - ${String(BUSINESS_RULES.CLOSING_HOUR).padStart(2, "0")}:00 | Duración máx: ${BUSINESS_RULES.MAX_DURATION_HOURS}h`,
    );
    console.log(
      ` Adaptadores: repo=${config.repoType}, notifier=${config.notifierType}, clock=${config.clockType}`,
    );
    console.log(` Servidor escuchando en http://localhost:${config.port}`);
    console.log(`=======================================================`);
  });
}

main().catch((error) => {
  console.error("Failed to start application:", error);
  process.exit(1);
});
