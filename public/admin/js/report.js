// js/report.js - Show the sales report

document.addEventListener("DOMContentLoaded", function () {
  // Initial load
  fetchAndDisplayReport();
});

/**
 * Fetches the sales report and shows it in a table with the total revenue.
 */
async function fetchAndDisplayReport() {
  const container = document.getElementById("report");

  try {
    let response = await fetch(ADMIN_API + "/reports/sales");

    if (response.status === 200) {
      let result = await response.json();

      let totalRevenue = parseFloat(result.revenue);
      document.getElementById("revenue").textContent =
        "Total revenue: " + totalRevenue + " BD";

      if (result.data.length === 0) {
        container.innerHTML = "<p>No orders yet.</p>";
        return;
      }

      let html = `
                <table>
                    <tr>
                        <th>Order ID</th>
                        <th>User ID</th>
                        <th>Total</th>
                        <th>Date</th>
                    </tr>`;

      result.data.forEach((order) => {
        let orderTotal = parseFloat(order.total);
        html += `
                    <tr>
                        <td>${order.order_id}</td>
                        <td>${order.user_id}</td>
                        <td>${orderTotal} BD</td>
                        <td>${escapeHtml(order.created_at)}</td>
                    </tr>`;
      });

      html += "</table>";
      container.innerHTML = html;
    } else {
      console.log("Error: Status", response.status);
      container.innerHTML = "<p>Error loading the report.</p>";
    }
  } catch (error) {
    console.log("Error fetching report:", error);
    container.innerHTML = "<p>Network error or server unavailable.</p>";
  }
}
