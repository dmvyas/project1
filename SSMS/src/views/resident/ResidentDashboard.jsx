import React, { useEffect, useState } from "react";
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Notification from "../../components/notification";
import client from "../../utils/httpClient";

const pinSchema = yup.object({
  visitorName: yup.string().required('Visitor name is required (e.g., Milk Man, Maid)'),
  code: yup.string().matches(/^\d{4}$/, 'PIN must be exactly 4 digits').required('PIN is required'),
  validFrom: yup.string().nullable(),
  validTo: yup.string().nullable(),
});

const ResidentDashboard = () => {
  const [pending, setPending] = useState([]);
  const [savingPin, setSavingPin] = useState(false);
  const [flatNo, setFlatNo] = useState(localStorage.getItem("flatNo") || "");
  const [loading, setLoading] = useState(false);
  const [pins, setPins] = useState([]);
  const [loadingPins, setLoadingPins] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: yupResolver(pinSchema) });

  const loadPending = async () => {
    setLoading(true);
    try {
      if (!flatNo) { setPending([]); return; }
      const { data } = await client.get('/visitors', { params: { flatNo, page: 1, limit: 50 } });
      const rows = Array.isArray(data) ? data : (data.results || []);
      setPending(rows.filter(v => v.status === 'pending'));
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  const takeAction = async (id, decision) => {
    try {
      const endpoint = decision === 'approve' ? 'approve' : 'deny';
      await client.post(`/visitors/${id}/${endpoint}`);
      Notification.showSuccessMessage('Success', `Request ${decision}d`);
      loadPending();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const loadPins = async () => {
    setLoadingPins(true);
    try {
      const { data } = await client.get('/residents/pins');
      setPins(Array.isArray(data) ? data : []);
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setLoadingPins(false);
    }
  };

  const savePin = async (values) => {
    setSavingPin(true);
    try {
      await client.post('/residents/pin', { 
        visitorName: values.visitorName,
        code: values.code, 
        validFrom: values.validFrom || undefined, 
        validTo: values.validTo || undefined 
      });
      Notification.showSuccessMessage('Success', `PIN generated for ${values.visitorName}`);
      reset();
      loadPins();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setSavingPin(false);
    }
  };

  const deletePin = async (id) => {
    if (!window.confirm('Are you sure you want to delete this PIN?')) return;
    try {
      await client.delete(`/residents/pin/${id}`);
      Notification.showSuccessMessage('Success', 'PIN deleted');
      loadPins();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  useEffect(() => { 
    loadPending(); 
    loadPins();
  }, [flatNo]);

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white border rounded shadow p-4">
        <div className="flex items-center gap-2 mb-3">
          <input value={flatNo} onChange={(e)=>{ setFlatNo(e.target.value); localStorage.setItem('flatNo', e.target.value); }} className="border rounded px-3 py-2" placeholder="Your Flat No"/>
          <button onClick={loadPending} className="bg-customGreen text-white px-3 py-2 rounded">Load</button>
        </div>
        <h2 className="text-lg font-bold mb-4">Pending Visitor Approvals</h2>
        <div className="overflow-auto">
          {loading ? <div className="p-6">Loading...</div> : (pending.length === 0 ? <div className="p-6">No pending visitors.</div> : (
            <table className="min-w-full">
              <thead>
                <tr className="text-left">
                  <th className="px-4 pb-2">Name</th>
                  <th className="px-4 pb-2">Phone</th>
                  <th className="px-4 pb-2">Flat</th>
                  <th className="px-4 pb-2">Purpose</th>
                  <th className="px-4 pb-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {(pending || []).map((v) => (
                  <tr key={v._id} className="odd:bg-gray-50">
                    <td className="px-4 py-2">{v.name}</td>
                    <td className="px-4 py-2">{v.phone}</td>
                    <td className="px-4 py-2">{v.flatNo}</td>
                    <td className="px-4 py-2">{v.purpose}</td>
                    <td className="px-4 py-2 space-x-2">
                      <button onClick={() => takeAction(v._id, 'approve')} className="bg-green-600 text-white px-3 py-1 rounded">Approve</button>
                      <button onClick={() => takeAction(v._id, 'deny')} className="bg-red-600 text-white px-3 py-1 rounded">Deny</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-4">Generate PIN for Everyday Visitor</h2>
        <p className="text-sm text-gray-600 mb-4">Create a 4-digit PIN for regular visitors like Milk Man, Maid, Newspaper Boy, etc.</p>
        <form onSubmit={handleSubmit(savePin)} className="grid md:grid-cols-5 gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Visitor Name *</label>
            <input {...register('visitorName')} className="border rounded px-3 py-2 w-full" placeholder="e.g., Milk Man, Maid"/>
            {errors.visitorName && <div className="text-red-600 text-sm">{errors.visitorName.message}</div>}
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">4-Digit PIN *</label>
            <input {...register('code')} className="border rounded px-3 py-2 w-full" placeholder="1234" maxLength="4"/>
            {errors.code && <div className="text-red-600 text-sm">{errors.code.message}</div>}
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Valid From (Optional)</label>
            <input type="date" {...register('validFrom')} className="border rounded px-3 py-2 w-full"/>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Valid To (Optional)</label>
            <input type="date" {...register('validTo')} className="border rounded px-3 py-2 w-full"/>
          </div>
          <div className="flex items-end">
            <button disabled={savingPin} type="submit" className="bg-customGreen text-white px-4 py-2 rounded disabled:opacity-50 w-full">{savingPin ? 'Generating...' : 'Generate PIN'}</button>
          </div>
        </form>

        <div className="mt-6">
          <h3 className="text-md font-semibold mb-3">Your Active PINs</h3>
          {loadingPins ? (
            <div className="p-4 text-center text-gray-500">Loading PINs...</div>
          ) : pins.length === 0 ? (
            <div className="p-4 text-center text-gray-500">No PINs generated yet. Create one above.</div>
          ) : (
            <div className="overflow-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="text-left border-b">
                    <th className="px-4 pb-2">Visitor Name</th>
                    <th className="px-4 pb-2">PIN Code</th>
                    <th className="px-4 pb-2">Valid From</th>
                    <th className="px-4 pb-2">Valid To</th>
                    <th className="px-4 pb-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pins.map((pin) => (
                    <tr key={pin._id || pin.id} className="border-b odd:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{pin.visitorName}</td>
                      <td className="px-4 py-2">
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded font-mono text-lg">{pin.code}</span>
                      </td>
                      <td className="px-4 py-2">{pin.validFrom ? new Date(pin.validFrom).toLocaleDateString() : 'Always'}</td>
                      <td className="px-4 py-2">{pin.validTo ? new Date(pin.validTo).toLocaleDateString() : 'Always'}</td>
                      <td className="px-4 py-2">
                        <button
                          onClick={() => deletePin(pin._id || pin.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResidentDashboard;
