#!/usr/bin/env python3
"""
Generate publication-quality ER Diagram for Handloom Weaver Cooperative Database
Outputs:
  - er_diagram.png (High-resolution raster, 300 DPI)
  - er_diagram.pdf (Vector graphic format)
"""

import matplotlib.pyplot as plt
import matplotlib.patches as patches

# Setup figure canvas
fig, ax = plt.subplots(figsize=(22, 14), dpi=300)
ax.set_xlim(0, 22)
ax.set_ylim(0, 14)
ax.axis('off')

# Color palette: elegant academic / database blue-gray theme
TITLE_COLOR = "#1A2530"
BOX_BG = "#FFFFFF"
BORDER_COLOR = "#2C3E50"
PK_COLOR = "#C0392B"     # Red/Crimson for PK
FK_COLOR = "#2980B9"     # Blue for FK
UK_COLOR = "#27AE60"     # Green for UK
HEADER_BG = "#34495E"
HEADER_TEXT = "#FFFFFF"
LINE_COLOR = "#4A6572"

# Title block
ax.text(11, 13.5, "Handloom Weaver Cooperative Order Book — Entity Relationship Diagram", 
        fontsize=16, fontweight='bold', ha='center', va='center', color=TITLE_COLOR)
ax.text(11, 13.1, "Relational Schema Model with Primary Keys, Foreign Keys, Unique Constraints & Cardinalities", 
        fontsize=11, fontstyle='italic', ha='center', va='center', color="#555555")

# Entity definitions with coordinates (x, y, width, height)
# (x, y) is bottom-left
entities = {
    "CUSTOMERS": {
        "x": 0.8, "y": 9.2, "w": 3.8, "h": 2.8,
        "pk": ["customer_id: INT (PK)"],
        "uk": ["customer_code: VARCHAR(20) (UK)"],
        "fields": ["customer_name: VARCHAR(100)", "phone: VARCHAR(20)", "email: VARCHAR(100)", "address: TEXT", "created_at: TIMESTAMP"]
    },
    "ORDERS": {
        "x": 6.2, "y": 9.2, "w": 4.2, "h": 3.2,
        "pk": ["order_id: INT (PK)"],
        "uk": ["order_number: VARCHAR(30) (UK)"],
        "fk": ["customer_id: INT (FK -> customers)"],
        "fields": ["order_date: DATE", "due_date: DATE", "status: VARCHAR(20)", "total_amount: NUMERIC(12,2)", "notes: TEXT", "created_at: TIMESTAMP"]
    },
    "ORDER_ITEMS": {
        "x": 12.0, "y": 9.2, "w": 4.2, "h": 3.0,
        "pk": ["order_item_id: INT (PK)"],
        "uk": ["(order_id, fabric_type) (UK)"],
        "fk": ["order_id: INT (FK -> orders, CASCADE)"],
        "fields": ["fabric_type: VARCHAR(50)", "required_metres: NUMERIC(10,2)", "rate_per_metre: NUMERIC(10,2)", "line_total: NUMERIC(12,2) [GEN]"]
    },
    "MEMBERS": {
        "x": 0.8, "y": 3.8, "w": 4.2, "h": 3.6,
        "pk": ["member_id: INT (PK)"],
        "uk": ["member_code: VARCHAR(20) (UK)", "email: VARCHAR(100) (UK)"],
        "fields": ["full_name: VARCHAR(100)", "phone: VARCHAR(20)", "address: TEXT", "join_date: DATE", "status: VARCHAR(20)", "bank_account_no: VARCHAR(30)", "created_at: TIMESTAMP"]
    },
    "ALLOCATIONS": {
        "x": 6.8, "y": 4.2, "w": 4.6, "h": 3.4,
        "pk": ["allocation_id: INT (PK)"],
        "uk": ["(allocation_id, member_id) (UK)"],
        "fk": ["order_id: INT (FK -> orders, RESTRICT)", "member_id: INT (FK -> members, RESTRICT)", "order_item_id: INT (FK -> items, SET NULL)"],
        "fields": ["allocation_date: DATE", "target_metres: NUMERIC(10,2)", "status: VARCHAR(20)", "created_at: TIMESTAMP"]
    },
    "YARN_TYPES": {
        "x": 17.2, "y": 9.2, "w": 4.0, "h": 2.8,
        "pk": ["yarn_type_id: INT (PK)"],
        "uk": ["yarn_code: VARCHAR(20) (UK)"],
        "fields": ["yarn_name: VARCHAR(100)", "unit: VARCHAR(10) ['kg']", "cost_per_kg: NUMERIC(10,2)", "description: TEXT"]
    },
    "YARN_ISSUES": {
        "x": 14.5, "y": 3.8, "w": 4.6, "h": 3.6,
        "pk": ["yarn_issue_id: INT (PK)"],
        "uk": ["issue_reference: VARCHAR(30) (UK)"],
        "fk": ["order_id: INT (FK -> orders, RESTRICT)", "member_id: INT (FK -> members, RESTRICT)", "yarn_type_id: INT (FK -> yarn_types)", "allocation_id: INT (FK -> alloc, SET NULL)"],
        "fields": ["issue_date: DATE", "quantity_kg: NUMERIC(10,2)", "created_at: TIMESTAMP"]
    },
    "FABRIC_RECEIPTS": {
        "x": 6.8, "y": 0.3, "w": 4.6, "h": 3.2,
        "pk": ["fabric_receipt_id: INT (PK)"],
        "uk": ["receipt_reference: VARCHAR(30) (UK)"],
        "fk": ["(allocation_id, member_id) (FK -> alloc, RESTRICT)"],
        "fields": ["receipt_date: DATE", "quantity_metres: NUMERIC(10,2)", "quality_status: VARCHAR(20)", "remarks: TEXT", "created_at: TIMESTAMP"]
    },
    "PAYMENTS": {
        "x": 0.8, "y": 0.3, "w": 4.2, "h": 3.0,
        "pk": ["payment_id: INT (PK)"],
        "uk": ["payment_reference: VARCHAR(30) (UK)"],
        "fk": ["member_id: INT (FK -> members, RESTRICT)", "order_id: INT (FK -> orders, SET NULL)"],
        "fields": ["payment_date: DATE", "amount: NUMERIC(10,2)", "payment_status: VARCHAR(20)", "payment_mode: VARCHAR(20)", "created_at: TIMESTAMP"]
    }
}

# Function to draw an entity table box
def draw_entity(ax, name, info):
    x, y, w, h = info["x"], info["y"], info["w"], info["h"]
    
    # Outer box shadow
    shadow = patches.FancyBboxPatch((x+0.05, y-0.05), w, h, boxstyle="round,pad=0.04,rounding_size=0.15",
                                    facecolor="#D0D3D4", edgecolor="none", zorder=1)
    ax.add_patch(shadow)
    
    # Outer main box
    box = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.04,rounding_size=0.15",
                                 facecolor=BOX_BG, edgecolor=BORDER_COLOR, linewidth=1.5, zorder=2)
    ax.add_patch(box)
    
    # Header box
    header_h = 0.45
    header = patches.FancyBboxPatch((x, y + h - header_h), w, header_h,
                                    boxstyle="round,pad=0.04,rounding_size=0.15",
                                    facecolor=HEADER_BG, edgecolor=BORDER_COLOR, linewidth=1.2, zorder=3)
    ax.add_patch(header)
    
    # Entity Title
    ax.text(x + w/2, y + h - header_h/2, name, color=HEADER_TEXT,
            fontsize=9.5, fontweight='bold', ha='center', va='center', zorder=4)
    
    # Print fields
    curr_y = y + h - header_h - 0.22
    line_spacing = 0.21
    font_sz = 7.2
    
    if "pk" in info:
        for f in info["pk"]:
            ax.text(x + 0.15, curr_y, "[PK] " + f, fontsize=font_sz, fontweight='bold', color=PK_COLOR, zorder=4)
            curr_y -= line_spacing
            
    if "uk" in info:
        for f in info["uk"]:
            ax.text(x + 0.15, curr_y, "[UK] " + f, fontsize=font_sz, fontweight='bold', color=UK_COLOR, zorder=4)
            curr_y -= line_spacing
            
    if "fk" in info:
        for f in info["fk"]:
            ax.text(x + 0.15, curr_y, "[FK] " + f, fontsize=font_sz, color=FK_COLOR, zorder=4)
            curr_y -= line_spacing
            
    if "fields" in info:
        for f in info["fields"]:
            ax.text(x + 0.15, curr_y, "• " + f, fontsize=font_sz, color="#2C3E50", zorder=4)
            curr_y -= line_spacing

# Draw all entities
for name, info in entities.items():
    draw_entity(ax, name, info)

# Helper function to draw relationship connector lines
def draw_relation(ax, p1, p2, label="", card1="1", card2="N", style="solid", connectionstyle="arc3,rad=0.0"):
    arrowprops = dict(arrowstyle="-|>", color=LINE_COLOR, lw=1.5, ls=style, connectionstyle=connectionstyle)
    ax.annotate("", xy=p2, xytext=p1, arrowprops=arrowprops, zorder=1)
    
    # Midpoint for label
    mx = (p1[0] + p2[0]) / 2
    my = (p1[1] + p2[1]) / 2
    
    if label:
        ax.text(mx, my + 0.12, label, fontsize=7, color="#34495E", ha='center', va='center',
                bbox=dict(boxstyle="square,pad=0.15", fc="#ECF0F1", ec="none", alpha=0.85), zorder=5)
    if card1:
        ax.text(p1[0] + 0.18, p1[1] + 0.1, card1, fontsize=7.5, fontweight='bold', color="#2C3E50", zorder=5)
    if card2:
        ax.text(p2[0] - 0.22, p2[1] + 0.1, card2, fontsize=7.5, fontweight='bold', color="#2C3E50", zorder=5)

# Relationships:
# 1. Customers -> Orders (1:N)
draw_relation(ax, (4.6, 10.6), (6.2, 10.6), label="places", card1="1", card2="N")

# 2. Orders -> Order Items (1:N, CASCADE)
draw_relation(ax, (10.4, 10.6), (12.0, 10.6), label="contains (CASCADE)", card1="1", card2="N")

# 3. Orders -> Allocations (1:N, RESTRICT)
draw_relation(ax, (8.3, 9.2), (8.3, 7.6), label="allocated to", card1="1", card2="N")

# 4. Members -> Allocations (1:N, RESTRICT)
draw_relation(ax, (5.0, 5.8), (6.8, 5.8), label="assigned", card1="1", card2="N")

# 5. Allocations -> Fabric Receipts (1:N, RESTRICT)
draw_relation(ax, (9.1, 4.2), (9.1, 3.5), label="produces", card1="1", card2="N")

# 6. Yarn Types -> Yarn Issues (1:N, RESTRICT)
draw_relation(ax, (17.2, 9.2), (16.8, 7.4), label="stocked as", card1="1", card2="N", connectionstyle="arc3,rad=-0.15")

# 7. Orders -> Yarn Issues (1:N, RESTRICT)
draw_relation(ax, (10.4, 9.5), (14.5, 6.5), label="materials for", card1="1", card2="N", connectionstyle="arc3,rad=0.1")

# 8. Members -> Payments (1:N, RESTRICT)
draw_relation(ax, (2.9, 3.8), (2.9, 3.3), label="receives wages", card1="1", card2="N")

# 9. Allocations -> Yarn Issues (1:N, SET NULL)
draw_relation(ax, (11.4, 5.5), (14.5, 5.5), label="issues yarn (SET NULL)", card1="1", card2="N")

# 10. Orders -> Payments (1:N, SET NULL)
draw_relation(ax, (6.2, 9.4), (4.2, 3.3), label="wages for order (SET NULL)", card1="1", card2="N", connectionstyle="arc3,rad=0.25")

# Legend box at bottom right
legend_x, legend_y, legend_w, legend_h = 13.5, 0.4, 7.8, 2.5
lbox = patches.FancyBboxPatch((legend_x, legend_y), legend_w, legend_h,
                             boxstyle="round,pad=0.03,rounding_size=0.15",
                             facecolor="#F8F9F9", edgecolor="#BDC3C7", linewidth=1.2, zorder=2)
ax.add_patch(lbox)
ax.text(legend_x + 0.3, legend_y + legend_h - 0.3, "Notation & Integrity Rules Legend", 
        fontsize=9, fontweight='bold', color="#2C3E50", zorder=3)

ax.text(legend_x + 0.3, legend_y + 1.6, "[PK]  Primary Key: Unique surrogate identifier", fontsize=7.5, color=PK_COLOR, zorder=3)
ax.text(legend_x + 0.3, legend_y + 1.25, "[UK]  Candidate / Unique Key: Natural unique business code", fontsize=7.5, color=UK_COLOR, zorder=3)
ax.text(legend_x + 0.3, legend_y + 0.9, "[FK]  Foreign Key: Referential integrity link to parent", fontsize=7.5, color=FK_COLOR, zorder=3)
ax.text(legend_x + 0.3, legend_y + 0.55, "• CASCADE: Child records deleted with parent (e.g. Order Items)", fontsize=7, color="#555555", zorder=3)
ax.text(legend_x + 0.3, legend_y + 0.25, "• RESTRICT: Prevents parent deletion if operational records exist", fontsize=7, color="#555555", zorder=3)

plt.tight_layout()
plt.savefig("er_diagram.png", dpi=300, bbox_inches='tight')
plt.savefig("er_diagram.pdf", bbox_inches='tight')
print("Successfully generated er_diagram.png and er_diagram.pdf")
