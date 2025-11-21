import React, { useEffect, useState } from "react";
import { url } from "../../utils/Constants";
import Notification from "../../components/notification";

const StatCard = ({ title, value }) => (
  <div className="bg-white border rounded shadow p-6 text-center">
    <div className="text-gray-500 text-sm">{title}</div>
    <div className="text-3xl font-bold mt-2">{value ?? 0}</div>
  </div>
);

const SimplifiedDashboard = () => {
  const [metrics, setMetrics] = useState({
    totalVisitorsToday: 0,
    visitorsInside: 0,
    approvalsPending: 0,
    exitsPending: 0,
  });

  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${url}/admin/metrics`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load metrics");
      setMetrics(data);
    } catch (e) {
      Notification.showErrorMessage("Error", e.message || "Server error!");
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Visitors Today" value={metrics.totalVisitorsToday} />
        <StatCard title="Visitors Inside Now" value={metrics.visitorsInside} />
        <StatCard title="Approvals Pending" value={metrics.approvalsPending} />
        <StatCard title="Exits Pending" value={metrics.exitsPending} />
      </div>
    </div>
  );
};

export default SimplifiedDashboard;

