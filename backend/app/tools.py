"""Custom tools for the support agent: get_order_status (mock data, no external API)."""
import re
from langchain_core.tools import tool

# Mock order database for GM (Lahore-based clothing brand): order_id -> {status, optional tracking}
ORDERS = {
    "1001": {"status": "Shipped", "tracking": "GM-PK-1001"},
    "1002": {"status": "Processing"},
    "1003": {"status": "Delivered", "tracking": "GM-PK-1003"},
    "1004": {"status": "Pending"},
    "1005": {"status": "Shipped", "tracking": "GM-PK-1005"},
    "123": {"status": "Shipped", "tracking": "GM-PK-123"},
    "456": {"status": "Processing"},
    "789": {"status": "Delivered", "tracking": "GM-PK-789"},
}


@tool
def get_order_status(order_id: str) -> str:
    """Look up the current status of a GM customer order by order number.
    Use this when the user asks about their order status, where their order is, or tracking.
    """
    # Normalize: extract digits only (e.g. "order #1001" -> "1001")
    normalized = re.sub(r"\D", "", str(order_id).strip())
    if not normalized:
        return "Order not found. Please provide a valid GM order number (e.g. 1001 or #1001)."
    info = ORDERS.get(normalized)
    if not info:
        return f"Order #{normalized} not found. Please check the order number and try again, or contact GM support at support@gm.pk."
    status = info.get("status", "Unknown")
    tracking = info.get("tracking", "")
    if tracking:
        return f"Order #{normalized}: {status}. Tracking number: {tracking}."
    return f"Order #{normalized}: {status}."
