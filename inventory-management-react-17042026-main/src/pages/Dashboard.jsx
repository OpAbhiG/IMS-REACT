import { apiFetch } from "../api";
import PageHeader from "../components/PageHeader";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Doughnut, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from "chart.js";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
);

// One colour palette used by the charts and the category cards
const PALETTE = [
  "#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed",
  "#0891b2", "#db2777", "#65a30d", "#ea580c", "#475569",
];

const colorAt = (i) => PALETTE[i % PALETTE.length];

function StatCard({ icon, label, value, color }) {
  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex align-items-center gap-3 p-4">
        <div
          className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
          style={{
            width: 56,
            height: 56,
            backgroundColor: `${color}1a`,
            color: color,
            fontSize: "1.5rem",
          }}
        >
          <i className={`bi ${icon}`}></i>
        </div>
        <div>
          <div className="text-muted small">{label}</div>
          <div className="fw-bold fs-4" style={{ color }}>
            {value}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const handleItemClick = (itemName) => {
    navigate(`/view-items?item=${encodeURIComponent(itemName)}`);
  };

  const [totalItems, setTotalItems] = useState(0);
  const [totalValue, setTotalValue] = useState(0);
  const [registeredThisMonth, setRegisteredThisMonth] = useState(0);
  const [recentItems, setRecentItems] = useState([]);
  const [categoryData, setCategoryData] = useState([]);

  useEffect(() => {
    apiFetch("/api/assets")
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data)) return;

        // Total items
        setTotalItems(data.length);

        // Total value of all assets
        const value = data.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
        setTotalValue(value);

        // Items registered in the current month (uses the "Registered On" date)
        const now = new Date();
        const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const thisMonth = data.filter(
          (item) => item.registered_on && String(item.registered_on).startsWith(ym)
        ).length;
        setRegisteredThisMonth(thisMonth);

        // 5 most recently added items (highest id = newest)
        const recent = [...data].sort((a, b) => b.id - a.id).slice(0, 5);
        setRecentItems(recent);

        // Group by item name, biggest category first
        const map = {};
        data.forEach((item) => {
          const key = item.itemName || "Others";
          map[key] = (map[key] || 0) + 1;
        });

        const formatted = Object.keys(map)
          .map((k) => ({ name: k, value: map[k] }))
          .sort((a, b) => b.value - a.value);

        setCategoryData(formatted);
      })
      .catch((err) => console.log("API Error:", err));
  }, []);

  // Category Distribution
  const doughnutData = {
    labels: categoryData.map((c) => c.name),
    datasets: [
      {
        data: categoryData.map((c) => c.value),
        backgroundColor: categoryData.map((_, i) => colorAt(i)),
        borderWidth: 3,
      },
    ],
  };

  // Items per Category
  const barData = {
    labels: categoryData.map((c) => c.name),
    datasets: [
      {
        label: "Items Count",
        data: categoryData.map((c) => c.value),
        backgroundColor: categoryData.map((_, i) => colorAt(i)),
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="container py-5">
      <PageHeader
        title="Inventory Dashboard"
        subtitle="Monitor and manage your inventory system efficiently"
        icon="bi-bar-chart"
      />

      {/* ACTION BUTTONS */}
      <div className="d-flex justify-content-end gap-2 flex-wrap mb-4">
        <Link to="/add-item" className="btn btn-primary px-4">
          <i className="bi bi-plus-circle me-2"></i>
          Register New Item
        </Link>
        <Link to="/view-items" className="btn btn-outline-primary px-4">
          <i className="bi bi-list-check me-2"></i>
          View All Items
        </Link>
      </div>

      {/* SUMMARY CARDS */}
      <div className="row g-4 mb-5">
        <div className="col-lg-3 col-sm-6">
          <StatCard
            icon="bi-box-seam"
            label="Total Assets"
            value={totalItems.toLocaleString("en-IN")}
            color="#2563eb"
          />
        </div>
        <div className="col-lg-3 col-sm-6">
          <StatCard
            icon="bi-tags"
            label="Categories"
            value={categoryData.length}
            color="#16a34a"
          />
        </div>
        <div className="col-lg-3 col-sm-6">
          <StatCard
            icon="bi-calendar-plus"
            label="Registered This Month"
            value={registeredThisMonth}
            color="#f59e0b"
          />
        </div>
        <div className="col-lg-3 col-sm-6">
          <StatCard
            icon="bi-currency-rupee"
            label="Total Value"
            value={`₹ ${totalValue.toLocaleString("en-IN")}`}
            color="#7c3aed"
          />
        </div>
      </div>

      {/* CHARTS */}
      <div className="row g-4 mb-5">
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title mb-4">Category Distribution</h5>
              <div className="chart-container">
                {categoryData.length > 0 ? (
                  <Doughnut
                    data={doughnutData}
                    options={{
                      maintainAspectRatio: false,
                      plugins: { legend: { position: "bottom" } },
                    }}
                  />
                ) : (
                  <p className="text-center text-muted py-5">
                    Add items to see charts
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-body">
              <h5 className="card-title mb-4">Items per Category</h5>
              <div className="chart-container">
                {categoryData.length > 0 ? (
                  <Bar
                    data={barData}
                    options={{
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { y: { beginAtZero: true } },
                    }}
                  />
                ) : (
                  <p className="text-center text-muted py-5">
                    Add items to see bar chart
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RECENTLY ADDED */}
      <div className="card border-0 shadow-sm mb-5">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="card-title mb-0">Recently Added</h5>
            <Link to="/view-items" className="small text-decoration-none">
              View all →
            </Link>
          </div>

          {recentItems.length > 0 ? (
            <div className="list-group list-group-flush">
              {recentItems.map((item) => {
                const catIndex = categoryData.findIndex(
                  (c) => c.name === (item.itemName || "Others")
                );
                const color = colorAt(catIndex >= 0 ? catIndex : 0);

                return (
                  <button
                    key={item.id}
                    type="button"
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-0"
                    onClick={() => handleItemClick(item.itemName || "Others")}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          backgroundColor: color,
                          flexShrink: 0,
                        }}
                      ></span>
                      <div>
                        <div className="fw-semibold">{item.itemName}</div>
                        <div className="small text-muted">
                          {item.model}
                          {item.serialNumber ? ` · SN: ${item.serialNumber}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="text-end small text-muted">
                      <div>{item.username}</div>
                      <div>
                        {item.registered_on
                          ? String(item.registered_on).slice(0, 10)
                          : ""}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-muted py-4 mb-0">
              No items yet. Register your first item to see it here.
            </p>
          )}
        </div>
      </div>

      {/* CATEGORY CARDS */}
      <div className="row g-4">
        {categoryData.length > 0 ? (
          categoryData.map((cat, i) => (
            <div key={cat.name} className="col-md-4 col-sm-6">
              <div
                className="card text-center p-4 h-100 border-0 shadow-sm"
                style={{
                  cursor: "pointer",
                  borderLeft: `5px solid ${colorAt(i)}`,
                }}
                onClick={() => handleItemClick(cat.name)}
              >
                <h5 className="mb-2">{cat.name}</h5>
                <h2 className="mb-0" style={{ color: colorAt(i) }}>
                  {cat.value}
                </h2>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12 text-center text-muted py-5">
            No items yet. Register some items to see category cards.
          </div>
        )}
      </div>
    </div>
  );
}