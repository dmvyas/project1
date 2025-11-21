import React, { useEffect, useState } from "react";
import Notification from "../../components/notification";
import client from "../../utils/httpClient";

const Reports = () => {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = async (resetPage=false) => {
    if (resetPage) setPage(1);
    setLoading(true);
    try {
      const params = { page: resetPage ? 1 : page, limit: 10 };
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      if (status) params.status = status;
      const { data } = await client.get('/admin/reports', { params });
      setRows(data.results || []);
      setCount(data.count || 0);
      setPages(data.pages || 1);
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const toCSV = () => {
    const header = ['Name','Flat No','Purpose','Status','Entry Time','Exit Time'];
    const lines = rows.map(r => [
      r.name ?? '',
      r.flatNo ?? '',
      r.purpose ?? '',
      r.status ?? '',
      r.entryTime ? new Date(r.entryTime).toISOString() : '',
      r.exitTime ? new Date(r.exitTime).toISOString() : ''
    ].map(v => `"${String(v).replace(/"/g,'""')}"`).join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suraksha-report-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6" style={{marginBottom: '55px'}}>
      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-4">Reports</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
          <div>
            <label className="block text-sm text-gray-700">From</label>
            <input type="date" className="border rounded px-3 py-2 w-full" value={fromDate} onChange={(e)=>setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-700">To</label>
            <input type="date" className="border rounded px-3 py-2 w-full" value={toDate} onChange={(e)=>setToDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-700">Status</label>
            <select className="border rounded px-3 py-2 w-full" value={status} onChange={(e)=>setStatus(e.target.value)}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="inside">Inside</option>
              <option value="denied">Denied</option>
              <option value="exited">Exited</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={()=>load(true)} className="bg-customGreen text-white px-4 py-2 rounded">Filter</button>
          </div>
          <div className="flex items-end">
            <button onClick={toCSV} className="bg-gray-700 text-white px-4 py-2 rounded">Export CSV</button>
          </div>
        </div>

        <div className="mb-2 text-sm text-gray-600">Total: {count}</div>

        {loading ? (
          <div className="p-6">Loading...</div>
        ) : rows.length === 0 ? (
          <div className="p-6">No data for selected filters.</div>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full">
              <thead>
                <tr className="text-left">
                  <th className="px-4 pb-2">Name</th>
                  <th className="px-4 pb-2">Flat No</th>
                  <th className="px-4 pb-2">Purpose</th>
                  <th className="px-4 pb-2">Status</th>
                  <th className="px-4 pb-2">Entry Time</th>
                  <th className="px-4 pb-2">Exit Time</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="odd:bg-gray-50">
                    <td className="px-4 py-2">{r.name}</td>
                    <td className="px-4 py-2">{r.flatNo}</td>
                    <td className="px-4 py-2">{r.purpose}</td>
                    <td className="px-4 py-2">{r.status}</td>
                    <td className="px-4 py-2">{r.entryTime ? new Date(r.entryTime).toLocaleString() : '-'}</td>
                    <td className="px-4 py-2">{r.exitTime ? new Date(r.exitTime).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-between items-center mt-3">
          <button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Prev</button>
          <div className="text-sm">Page {page} of {pages}</div>
          <button disabled={page>=pages} onClick={()=>setPage(p=>Math.min(pages,p+1))} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  );
};

export default Reports;
