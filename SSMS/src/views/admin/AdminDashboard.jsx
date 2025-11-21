import React, { useEffect, useState } from 'react';
import Dashboard from '../dashboard/SimplifiedDashboard';
import client from '../../utils/httpClient';
import Notification from '../../components/notification';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, guards, residents
  const [guards, setGuards] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddGuard, setShowAddGuard] = useState(false);
  const [showAddResident, setShowAddResident] = useState(false);
  const [addingGuard, setAddingGuard] = useState(false);
  const [addingResident, setAddingResident] = useState(false);
  const [newGuard, setNewGuard] = useState({ username: '', password: '', email: '' });
  const [newResident, setNewResident] = useState({ username: '', password: '', email: '', flatNo: '', mobile: '' });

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

  const addGuard = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!newGuard.username || !newGuard.password) {
      Notification.showErrorMessage('Error', 'Username and password are required');
      return;
    }
    setAddingGuard(true);
    try {
      const response = await client.post('/admin/guards', newGuard);
      console.log('Guard added successfully:', response.data);
      Notification.showSuccessMessage('Success', 'Guard added successfully');
      setShowAddGuard(false);
      setNewGuard({ username: '', password: '', email: '' });
      await loadGuards();
    } catch (e) {
      console.error('Error adding guard:', e);
      const errorMessage = e.response?.data?.error || e.message || 'Failed to add guard. Please try again.';
      Notification.showErrorMessage('Error', errorMessage);
    } finally {
      setAddingGuard(false);
    }
  };

  const addResident = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!newResident.username || !newResident.password) {
      Notification.showErrorMessage('Error', 'Username and password are required');
      return;
    }
    if (!newResident.flatNo) {
      Notification.showErrorMessage('Error', 'Flat No is required');
      return;
    }
    setAddingResident(true);
    try {
      const response = await client.post('/admin/residents', newResident);
      console.log('Resident added successfully:', response.data);
      Notification.showSuccessMessage('Success', 'Resident added successfully');
      setShowAddResident(false);
      setNewResident({ username: '', password: '', email: '', flatNo: '', mobile: '' });
      await loadResidents();
    } catch (e) {
      console.error('Error adding resident:', e);
      const errorMessage = e.response?.data?.error || e.message || 'Failed to add resident. Please try again.';
      Notification.showErrorMessage('Error', errorMessage);
    } finally {
      setAddingResident(false);
    }
  };

  const removeGuard = async (id) => {
    if (!window.confirm('Are you sure you want to remove this guard?')) return;
    try {
      await client.delete(`/admin/guards/${id}`);
      Notification.showSuccessMessage('Success', 'Guard removed successfully');
      loadGuards();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const removeResident = async (id) => {
    if (!window.confirm('Are you sure you want to remove this resident?')) return;
    try {
      await client.delete(`/admin/residents/${id}`);
      Notification.showSuccessMessage('Success', 'Resident removed successfully');
      loadResidents();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  useEffect(() => {
    if (activeTab === 'guards') loadGuards();
    if (activeTab === 'residents') loadResidents();
  }, [activeTab]);

  return (
    <div className="p-6">
      {/* Tabs */}
      <div className="flex mb-6 border-b">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2 font-medium ${activeTab === 'dashboard' ? 'border-b-2 border-cream-600 text-cream-600' : 'text-gray-600'}`}
        >
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab('guards')}
          className={`px-4 py-2 font-medium ${activeTab === 'guards' ? 'border-b-2 border-cream-600 text-cream-600' : 'text-gray-600'}`}
        >
          Manage Guards
        </button>
        <button
          onClick={() => setActiveTab('residents')}
          className={`px-4 py-2 font-medium ${activeTab === 'residents' ? 'border-b-2 border-cream-600 text-cream-600' : 'text-gray-600'}`}
        >
          Manage Residents
        </button>
      </div>

      {/* Content */}
      {activeTab === 'dashboard' && <Dashboard />}

      {activeTab === 'guards' && (
        <div className="bg-white border rounded shadow p-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold">Guards</h2>
            <button
              onClick={() => setShowAddGuard(true)}
              className="bg-customGreen text-white px-4 py-2 rounded"
            >
              Add Guard
            </button>
          </div>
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
                    <th className="px-4 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {guards.map((g) => (
                    <tr key={g._id || g.id} className="border-b">
                      <td className="px-4 py-2">{g.username}</td>
                      <td className="px-4 py-2">{g.email || '-'}</td>
                      <td className="px-4 py-2">{g.createdAt ? new Date(g.createdAt).toLocaleDateString() : '-'}</td>
                      <td className="px-4 py-2">
                        <button
                          onClick={() => removeGuard(g._id || g.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'residents' && (
        <div className="bg-white border rounded shadow p-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold">Residents</h2>
            <button
              onClick={() => setShowAddResident(true)}
              className="bg-customGreen text-white px-4 py-2 rounded"
            >
              Add Resident
            </button>
          </div>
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
                    <th className="px-4 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {residents.map((r) => (
                    <tr key={r._id || r.id} className="border-b">
                      <td className="px-4 py-2">{r.username}</td>
                      <td className="px-4 py-2">{r.flatNo || '-'}</td>
                      <td className="px-4 py-2">{r.mobile || '-'}</td>
                      <td className="px-4 py-2">{r.email || '-'}</td>
                      <td className="px-4 py-2">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '-'}</td>
                      <td className="px-4 py-2">
                        <button
                          onClick={() => removeResident(r._id || r.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Guard Dialog */}
      <Dialog 
        open={showAddGuard} 
        onClose={() => !addingGuard && setShowAddGuard(false)} 
        maxWidth="sm" 
        fullWidth
        disableEscapeKeyDown={addingGuard}
      >
        <form onSubmit={addGuard}>
          <DialogTitle>Add New Guard</DialogTitle>
          <DialogContent>
            <div className="space-y-4 pt-4">
              <div>
                <label className="block text-sm font-medium mb-1">Username *</label>
                <input
                  type="text"
                  className="w-full border rounded px-3 py-2"
                  value={newGuard.username}
                  onChange={(e) => setNewGuard({ ...newGuard, username: e.target.value })}
                  required
                  disabled={addingGuard}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password *</label>
                <input
                  type="password"
                  className="w-full border rounded px-3 py-2"
                  value={newGuard.password}
                  onChange={(e) => setNewGuard({ ...newGuard, password: e.target.value })}
                  required
                  disabled={addingGuard}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  className="w-full border rounded px-3 py-2"
                  value={newGuard.email}
                  onChange={(e) => setNewGuard({ ...newGuard, email: e.target.value })}
                  disabled={addingGuard}
                />
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button 
              type="button"
              onClick={() => setShowAddGuard(false)}
              disabled={addingGuard}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              variant="contained"
              disabled={addingGuard}
              style={{ backgroundColor: '#E6D3B3', color: 'white' }}
            >
              {addingGuard ? 'Adding...' : 'Add Guard'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Add Resident Dialog */}
      <Dialog 
        open={showAddResident} 
        onClose={() => !addingResident && setShowAddResident(false)} 
        maxWidth="sm" 
        fullWidth
        disableEscapeKeyDown={addingResident}
      >
        <form onSubmit={addResident}>
          <DialogTitle>Add New Resident</DialogTitle>
          <DialogContent>
            <div className="space-y-4 pt-4">
              <div>
                <label className="block text-sm font-medium mb-1">Username *</label>
                <input
                  type="text"
                  className="w-full border rounded px-3 py-2"
                  value={newResident.username}
                  onChange={(e) => setNewResident({ ...newResident, username: e.target.value })}
                  required
                  disabled={addingResident}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password *</label>
                <input
                  type="password"
                  className="w-full border rounded px-3 py-2"
                  value={newResident.password}
                  onChange={(e) => setNewResident({ ...newResident, password: e.target.value })}
                  required
                  disabled={addingResident}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Flat No *</label>
                <input
                  type="text"
                  className="w-full border rounded px-3 py-2"
                  value={newResident.flatNo}
                  onChange={(e) => setNewResident({ ...newResident, flatNo: e.target.value })}
                  required
                  placeholder="e.g., A-101, B-205"
                  disabled={addingResident}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  className="w-full border rounded px-3 py-2"
                  value={newResident.mobile}
                  onChange={(e) => setNewResident({ ...newResident, mobile: e.target.value })}
                  required
                  placeholder="10 digit mobile number"
                  disabled={addingResident}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  className="w-full border rounded px-3 py-2"
                  value={newResident.email}
                  onChange={(e) => setNewResident({ ...newResident, email: e.target.value })}
                  disabled={addingResident}
                />
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button 
              type="button"
              onClick={() => setShowAddResident(false)}
              disabled={addingResident}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              variant="contained"
              disabled={addingResident}
              style={{ backgroundColor: '#E6D3B3', color: 'white' }}
            >
              {addingResident ? 'Adding...' : 'Add Resident'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
