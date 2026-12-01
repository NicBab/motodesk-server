import "dotenv/config";
import { Client } from "pg";

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  await client.connect();

  const records = [
    {
      model: "Part",
      ids: [
        "cmx300liy0008jstyr1y6ssiw",
        "cmx30a3nv000bz8tyiia4od86",
        "cmx30a40s000hz8tyjy5pjylp",
        "cmx30idpj00080ktyo5noo6wm",
        "cmx30ryj8000bbktyfqxstmnm",
        "cmx30ryvj000hbktyomwwtu3r",
      ],
    },
    {
      model: "RepairOrder",
      ids: [
        "cmwvrosfj0004bstywf5ctiho",
        "cmwvrot3y000absty3ff8s41a",
        "cmwvrppfs0006s0tyejwac0c3",
      ],
    },
    {
      model: "EmployeeTimeEntry",
      ids: [
        "cmx3069th000hk4tyuhna21j1",
        "cmx30o4rc000hcsty29c4kp88",
      ],
    },
  ];

  try {
    await client.query("BEGIN");

    const results = [];

    for (const { model, ids } of records) {
      const result = await client.query(
        `
        UPDATE "${model}" AS r
        SET "shopLocationId" = sl."id"
        FROM "ShopLocation" AS sl
        WHERE r."organizationId" = sl."organizationId"
          AND r."shopLocationId" IS NULL
          AND sl."isDefault" = true
          AND sl."status" = 'ACTIVE'
          AND r."id" = ANY($1::text[])
        `,
        [ids],
      );

      if (result.rowCount !== ids.length) {
        throw new Error(
          `${model}: Expected ${ids.length} updates, ` +
          `received ${result.rowCount}`,
        );
      }

      results.push({
        model,
        updated: result.rowCount,
      });
    }

    const models = [
      "Part",
      "Vendor",
      "PurchaseOrder",
      "PartReturn",
      "RepairOrder",
      "Sale",
      "ServiceAppointment",
      "ServiceBay",
      "EmployeeTimeEntry",
    ];

    for (const model of models) {
      const result = await client.query(`
        SELECT COUNT(*)::int AS missing
        FROM "${model}"
        WHERE "shopLocationId" IS NULL
      `);

      if (result.rows[0].missing !== 0) {
        throw new Error(
          `${model} still contains unassigned records`,
        );
      }
    }

    await client.query("COMMIT");

    console.table(results);
    console.log("Location backfill completed successfully.");
    console.log("All nine operational models verified.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});