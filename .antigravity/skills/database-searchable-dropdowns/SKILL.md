---
name: database-searchable-dropdowns
description: >-
  Global cross-project standard mandating that every dropdown populated from
  database records (branches, warehouses, departments, products, suppliers,
  customers, units, categories, accounts, users, etc.) must be a searchable
  dropdown (combobox) with live filtering, keyboard navigation, dark mode,
  and CSS theme-variable styling — never a plain HTML select.
---

# Database Searchable Dropdowns Standard (Global Skill)

## Core Rule

1. **NEVER** use a plain HTML `<select>` for any dropdown whose options come from a database query or API endpoint (e.g., Branches, Warehouses, Departments, Products, Suppliers, Customers, Employees/Users, Units, Categories, Accounts, Currencies, Projects).
2. **ALWAYS** use a reusable `SearchableSelect` (Combobox) component that supports:
   - **Live text search** across both `label` and `sublabel` (e.g., Name + Code/SKU/Phone)
   - **Keyboard navigation** (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`)
   - **Click-outside to close** & auto-focus on the search input when opened
   - **Clearable selection** (`isClearable`) for filter bars and optional fields
   - **Theme-color awareness** (`var(--color-primary)`, `var(--color-primary-soft)`)
   - **Dark mode support** (`dark:` classes)
   - **Compact (`sm`) & Form (`md`) sizes**
3. A plain `<select>` is **only** permitted for small fixed static enums with 2–5 hardcoded options (e.g., `Priority: Low / Medium / High / Urgent`, `Status: Pending / Approved / Rejected`, `Rows per page: 15 / 25 / 50 / 100`).

See the global skill at `C:\Users\Juwel Rana\.gemini\config\skills\database-searchable-dropdowns\SKILL.md` for full reference templates.
