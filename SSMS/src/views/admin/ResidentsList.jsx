import React, { useEffect, useState } from 'react';
import client from '../../utils/httpClient';
import Notification from '../../components/notification';

const ResidentsList = () => {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadResidents = async () => {
    setLoading(true);
    try {
      const { data } = await client.get('/admin/residents');
      setResidents(data || []);
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResidents();
  }, []);

  return (
    <div className="p-6">
      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-4">Residents</h2>
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : residents.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No residents found</div>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full">
              <thead>
                <tr className="text-left border-b">
                  <th className="px-4 py-2">Username</th>
                  <th className="px-4 py-2">Flat No</th>
                  <th className="px-4 py-2">Mobile</th>
                  <th className="px-4 py-2">Email</th>
                  <th className="px-4 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {residents.map((r) => (
                  <tr key={r._id || r.id} className="border-b odd:bg-gray-50">
                    <td className="px-4 py-2">{r.username}</td>
                    <td className="px-4 py-2">{r.flatNo || '-'}</td>
                    <td className="px-4 py-2">{r.mobile || '-'}</td>
                    <td className="px-4 py-2">{r.email || '-'}</td>
                    <td className="px-4 py-2">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentsList;

