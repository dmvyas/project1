import React, { useEffect, useState } from 'react';
import client from '../../utils/httpClient';
import Notification from '../../components/notification';

const GuardsList = () => {
  const [guards, setGuards] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadGuards = async () => {
    setLoading(true);
    try {
      const { data } = await client.get('/admin/guards');
      setGuards(data || []);
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuards();
  }, []);

  return (
    <div className="p-6">
      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-4">Guards</h2>
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : guards.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No guards found</div>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full">
              <thead>
                <tr className="text-left border-b">
                  <th className="px-4 py-2">Username</th>
                  <th className="px-4 py-2">Email</th>
                  <th className="px-4 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {guards.map((g) => (
                  <tr key={g._id || g.id} className="border-b odd:bg-gray-50">
                    <td className="px-4 py-2">{g.username}</td>
                    <td className="px-4 py-2">{g.email || '-'}</td>
                    <td className="px-4 py-2">{g.createdAt ? new Date(g.createdAt).toLocaleDateString() : '-'}</td>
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

export default GuardsList;

