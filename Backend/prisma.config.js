require("dotenv/config");
const {
  defineConfig: ormConfig,
  postgres18,
  postgresDriver,
} = require("@prisma/orm-postgres/config");
const { definePrismaConfig } = require("prisma/config");

module.exports = definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: "./src/prisma/contract.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      connection: process.env.DATABASE_URL,
    },
  }),
});
