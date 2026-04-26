frappe.provide("invoice_automation");

invoice_automation.duplicate_item_parents = [
	"Sales Order",
	"Sales Invoice",
	"Quotation",
	"Delivery Note",
	"Purchase Order",
	"Purchase Invoice",
	"Purchase Receipt",
	"Material Request",
	"Supplier Quotation",
	"Stock Entry",
	"Pick List",
	"Request for Quotation",
	"Blanket Order",
];

invoice_automation.duplicate_item_child_tables = {
	"Sales Order": { child: "Sales Order Item", table: "items" },
	"Sales Invoice": { child: "Sales Invoice Item", table: "items" },
	"Quotation": { child: "Quotation Item", table: "items" },
	"Delivery Note": { child: "Delivery Note Item", table: "items" },
	"Purchase Order": { child: "Purchase Order Item", table: "items" },
	"Purchase Invoice": { child: "Purchase Invoice Item", table: "items" },
	"Purchase Receipt": { child: "Purchase Receipt Item", table: "items" },
	"Material Request": { child: "Material Request Item", table: "items" },
	"Supplier Quotation": { child: "Supplier Quotation Item", table: "items" },
	"Stock Entry": { child: "Stock Entry Detail", table: "items" },
	"Pick List": { child: "Pick List Item", table: "locations" },
	"Request for Quotation": { child: "Request for Quotation Item", table: "items" },
	"Blanket Order": { child: "Blanket Order Item", table: "items" },
};

function check_duplicate_on_change(frm, cdt, cdn, table_field) {
	const current = locals[cdt][cdn];
	if (!current.item_code) return;

	const rows = frm.doc[table_field] || [];
	const duplicate = rows.find(
		(row) => row.name !== cdn && row.item_code === current.item_code
	);

	if (duplicate) {
		frappe.model.set_value(cdt, cdn, "item_code", "");
		frappe.throw(
			__("Duplicate item not allowed: {0} is already in row {1}", [
				current.item_code,
				duplicate.idx,
			])
		);
	}
}

function validate_no_duplicates(frm, table_field) {
	const seen = new Map();
	for (const row of frm.doc[table_field] || []) {
		if (!row.item_code) continue;
		if (seen.has(row.item_code)) {
			frappe.throw(
				__("Duplicate item not allowed: {0} appears in row {1} and row {2}", [
					row.item_code,
					seen.get(row.item_code),
					row.idx,
				])
			);
		}
		seen.set(row.item_code, row.idx);
	}
}

for (const parent of invoice_automation.duplicate_item_parents) {
	const cfg = invoice_automation.duplicate_item_child_tables[parent];
	if (!cfg) continue;

	frappe.ui.form.on(cfg.child, {
		item_code(frm, cdt, cdn) {
			check_duplicate_on_change(frm, cdt, cdn, cfg.table);
		},
	});

	frappe.ui.form.on(parent, {
		validate(frm) {
			validate_no_duplicates(frm, cfg.table);
		},
	});
}
