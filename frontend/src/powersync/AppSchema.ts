import { column, Schema, Table } from '@powersync/web';

export const USERS_TABLE = 'users';
export const PRODUCTS_TABLE = 'products';
export const INVOICES_TABLE = 'sales_invoices';

export const AppSchema = new Schema({
  [USERS_TABLE]: new Table({
    email: column.text,
    name: column.text,
    role: column.text,
    tenant_id: column.text
  }),
  [PRODUCTS_TABLE]: new Table({
    name: column.text,
    code: column.text,
    category: column.text,
    price: column.real,
    stock_qty: column.real,
    tenant_id: column.text
  }),
  [INVOICES_TABLE]: new Table({
    invoice_number: column.text,
    customer_id: column.text,
    total_amount: column.real,
    status: column.text,
    created_at: column.text,
    tenant_id: column.text
  })
});

export type Database = (typeof AppSchema)['types'];

