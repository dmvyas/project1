import React, { useEffect, useState } from "react";
import client from '../../utils/httpClient';
import Notification from "../../components/notification";

const VisitorsPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ q: '' });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (filters.q) params.q = filters.q;
      const { data } = await client.get('/visitors', { params });
      setRows(Array.isArray(data) ? data : (data.results || []));
      setPages(data.pages || 1);
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  return (
    <div className="p-6" style={{marginBottom: '55px'}}>
      <div className="flex items-center gap-2 mb-4">
        <input className="border rounded px-3 py-2" placeholder="Search name/phone" value={filters.q} onChange={(e)=>setFilters({...filters, q: e.target.value})}/>
        <button onClick={()=>{ setPage(1); load(); }} className="bg-customGreen text-white px-4 py-2 rounded">Search</button>
      </div>
      <div className="bg-white border rounded shadow p-4 overflow-auto">
        {loading ? <div>Loading...</div> : rows.length === 0 ? <div className="p-6">No visitors found.</div> : (
          <table className="min-w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 pb-2">Name</th>
                <th className="px-4 pb-2">Phone</th>
                <th className="px-4 pb-2">Flat</th>
                <th className="px-4 pb-2">Purpose</th>
                <th className="px-4 pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v._id} className="odd:bg-gray-50">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{v.phone}</td>
                  <td className="px-4 py-2">{v.flatNo}</td>
                  <td className="px-4 py-2">{v.purpose}</td>
                  <td className="px-4 py-2">{v.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

export default VisitorsPage;
