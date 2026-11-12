import { column, Schema, Table } from '@powersync/web';

export const USERS_TABLE = 'users';
export const PRODUCTS_TABLE = 'products';
export const INVOICES_TABLE = 'sales_invoices';
export const SALES_ORDERS_TABLE = 'sales_orders';
export const PURCHASE_ORDERS_TABLE = 'purchase_orders';
export const CRM_LEADS_TABLE = 'crm_leads';
export const POS_SALES_TABLE = 'pos_sales';
export const COA_TABLE = 'chart_of_accounts';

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
    sku: column.text,
    purchase_price: column.real,
    sale_price: column.real,
    min_stock: column.integer,
    tenant_id: column.text
  }),
  [INVOICES_TABLE]: new Table({
    invoice_number: column.text,
    customer_id: column.text,
    total_amount: column.real,
    status: column.text,
    created_at: column.text,
    tenant_id: column.text
  }),
  [SALES_ORDERS_TABLE]: new Table({
    order_number: column.text,
    order_date: column.text,
    total_amount: column.real,
    status: column.text,
    tenant_id: column.text
  }),
  [PURCHASE_ORDERS_TABLE]: new Table({
    po_number: column.text,
    order_date: column.text,
    total_amount: column.real,
    status: column.text,
    tenant_id: column.text
  }),
  [CRM_LEADS_TABLE]: new Table({
    name: column.text,
    company_name: column.text,
    email: column.text,
    status: column.text,
    estimated_value: column.real,
    tenant_id: column.text
  }),
  [POS_SALES_TABLE]: new Table({
    receipt_number: column.text,
    total_amount: column.real,
    payment_method: column.text,
    sale_date: column.text,
    tenant_id: column.text
  }),
  [COA_TABLE]: new Table({
    code: column.text,
    name: column.text,
    type: column.integer,
    balance: column.real,
    tenant_id: column.text
  })
});

export type Database = (typeof AppSchema)['types'];

