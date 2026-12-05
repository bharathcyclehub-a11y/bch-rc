import postgres from 'postgres';

const sql = postgres('postgresql://postgres.hxxeelmxthcxbbgcspny:Pocketrccar%4099@aws-0-ap-south-1.pooler.supabase.com:5432/postgres');

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS caller_dispositions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      cart_id text NOT NULL,
      kind text NOT NULL DEFAULT 'order',
      outcome text NOT NULL,
      phone text,
      customer_name text,
      notes text,
      updated_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS caller_dispositions_cart_id_idx ON caller_dispositions (cart_id);
  `;
  console.log('Successfully created caller_dispositions table and index!');
  await sql.end();
}
main().catch(console.error);

