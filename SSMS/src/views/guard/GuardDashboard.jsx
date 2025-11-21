import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Notification from '../../components/notification';
import client from '../../utils/httpClient';

const schema = yup.object({
  name: yup.string().required('Name is required'),
  phone: yup.string().required('Phone is required').matches(/^\d{10}$/, 'Phone must be 10 digits'),
  flatNo: yup.string().required('Flat No is required'),
  purpose: yup.string().required('Purpose is required'),
  photo: yup.mixed().test('fileRequired', 'Photo is required', (value)=>!!value),
  pinCode: yup.string().nullable().matches(/^\d{4}$/, 'PIN must be exactly 4 digits')
});

const GuardDashboard = () => {
  const [submitting, setSubmitting] = useState(false);
  const [inside, setInside] = useState([]);
  const [approved, setApproved] = useState([]);
  const [pending, setPending] = useState([]);
  const [denied, setDenied] = useState([]);
  const [usePin, setUsePin] = useState(false);
  const [pinLookup, setPinLookup] = useState('');
  const [pinDetails, setPinDetails] = useState(null);
  const [loadingPinLookup, setLoadingPinLookup] = useState(false);

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm({ resolver: yupResolver(schema) });

  const loadInside = async () => {
    try {
      const data = (await client.get('/visitors', { params: { status: 'inside' } })).data;
      setInside(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const loadApproved = async () => {
    try {
      const data = (await client.get('/visitors', { params: { status: 'approved' } })).data;
      setApproved(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const loadPending = async () => {
    try {
      const data = (await client.get('/visitors', { params: { status: 'pending' } })).data;
      setPending(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const loadDenied = async () => {
    try {
      const data = (await client.get('/visitors', { params: { status: 'denied' } })).data;
      setDenied(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const submitVisitor = async (formData) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', formData.name);
      fd.append('phone', formData.phone);
      fd.append('flatNo', formData.flatNo);
      fd.append('purpose', formData.purpose);
      if (formData.photo && formData.photo[0]) fd.append('photo', formData.photo[0]);
      // Add PIN code if provided
      if (usePin && formData.pinCode) {
        fd.append('pinCode', formData.pinCode);
      }
      await client.post('/visitors', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      Notification.showSuccessMessage('Success', usePin && formData.pinCode ? 'Visitor registered and auto-approved with PIN' : 'Visitor registered');
      reset();
      setUsePin(false);
      loadInside();
      loadApproved();
      loadPending();
      loadDenied();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const markExit = async (id) => {
    try {
      await client.post('/guards/exit', { visitorId: id });
      Notification.showSuccessMessage('Success', 'Exit marked');
      loadInside();
      loadApproved();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const checkIn = async (id) => {
    try {
      await client.post('/guards/checkin', { visitorId: id });
      Notification.showSuccessMessage('Success', 'Checked in');
      loadInside();
      loadApproved();
    } catch (e) {
      Notification.showErrorMessage('Error', e.response?.data?.error || e.message);
    }
  };

  const lookupPin = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Validate PIN format
    const pinValue = pinLookup.trim();
    if (!pinValue || pinValue.length !== 4 || !/^\d{4}$/.test(pinValue)) {
      Notification.showErrorMessage('Error', 'Please enter a valid 4-digit PIN (numbers only)');
      return;
    }
    
    setLoadingPinLookup(true);
    setPinDetails(null);
    
    try {
      const response = await client.get(`/residents/pins/lookup/${pinValue}`);
      if (response.data) {
        setPinDetails(response.data);
        Notification.showSuccessMessage('Success', `PIN found for ${response.data.visitorName}`);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('PIN lookup error:', error);
      setPinDetails(null);
      const errorMsg = error.response?.data?.error || error.message || 'PIN not found or expired';
      Notification.showErrorMessage('Error', errorMsg);
    } finally {
      setLoadingPinLookup(false);
    }
  };

  const clearPinLookup = () => {
    setPinLookup('');
    setPinDetails(null);
  };

  useEffect(() => {
    loadInside();
    loadApproved();
    loadPending();
    loadDenied();
  }, []);

  return (
    <div className="p-6 grid gap-6">
      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">Register Visitor</h2>
        <form onSubmit={handleSubmit(submitVisitor)} className="grid md:grid-cols-2 gap-3">
          <div>
            <input className="border rounded px-3 py-2 w-full" placeholder="Full Name" {...register('name')} />
            {errors.name && <div className="text-red-600 text-sm">{errors.name.message}</div>}
          </div>
          <div>
            <input className="border rounded px-3 py-2 w-full" placeholder="Phone" {...register('phone')} />
            {errors.phone && <div className="text-red-600 text-sm">{errors.phone.message}</div>}
          </div>
          <div>
            <input className="border rounded px-3 py-2 w-full" placeholder="Flat No" {...register('flatNo')} />
            {errors.flatNo && <div className="text-red-600 text-sm">{errors.flatNo.message}</div>}
          </div>
          <div>
            <input className="border rounded px-3 py-2 w-full" placeholder="Purpose" {...register('purpose')} />
            {errors.purpose && <div className="text-red-600 text-sm">{errors.purpose.message}</div>}
          </div>
          <div className="md:col-span-2">
            <input type="file" accept="image/*" {...register('photo')} />
            {errors.photo && <div className="text-red-600 text-sm">{errors.photo.message}</div>}
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={usePin} 
                onChange={(e) => setUsePin(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700">Visitor has a PIN code (for everyday visitors like Milk Man, Maid, etc.)</span>
            </label>
          </div>
          {usePin && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">4-Digit PIN Code</label>
              <input 
                className="border rounded px-3 py-2 w-full" 
                placeholder="1234" 
                maxLength="4"
                {...register('pinCode')} 
              />
              {errors.pinCode && <div className="text-red-600 text-sm">{errors.pinCode.message}</div>}
              <p className="text-xs text-gray-500 mt-1">Enter the PIN provided by the resident. If valid, visitor will be auto-approved.</p>
            </div>
          )}
          <div>
            <button disabled={submitting} type="submit" className="bg-customGreen text-white px-4 py-2 rounded disabled:opacity-50">{submitting?'Saving...':'Add Visitor'}</button>
          </div>
        </form>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">Pending Approval</h2>
        <div className="overflow-auto">
          <table className="min-w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 pb-2">Name</th>
                <th className="px-4 pb-2">Phone</th>
                <th className="px-4 pb-2">Flat</th>
                <th className="px-4 pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(pending || []).map((v) => (
                <tr key={v._id} className="odd:bg-gray-50">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{v.phone}</td>
                  <td className="px-4 py-2">{v.flatNo}</td>
                  <td className="px-4 py-2">
                    <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm">Pending</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!pending || pending.length === 0) && <div className="p-4 text-center text-gray-500">No pending requests</div>}
        </div>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">Denied Requests</h2>
        <div className="overflow-auto">
          <table className="min-w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 pb-2">Name</th>
                <th className="px-4 pb-2">Phone</th>
                <th className="px-4 pb-2">Flat</th>
                <th className="px-4 pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(denied || []).map((v) => (
                <tr key={v._id} className="odd:bg-gray-50">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{v.phone}</td>
                  <td className="px-4 py-2">{v.flatNo}</td>
                  <td className="px-4 py-2">
                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm">Denied</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!denied || denied.length === 0) && <div className="p-4 text-center text-gray-500">No denied requests</div>}
        </div>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">Approved (Awaiting Entry)</h2>
        <div className="overflow-auto">
          <table className="min-w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 pb-2">Name</th>
                <th className="px-4 pb-2">Phone</th>
                <th className="px-4 pb-2">Flat</th>
                <th className="px-4 pb-2">Status</th>
                <th className="px-4 pb-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {(approved || []).map((v) => (
                <tr key={v._id} className="odd:bg-gray-50">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{v.phone}</td>
                  <td className="px-4 py-2">{v.flatNo}</td>
                  <td className="px-4 py-2">
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">Approved</span>
                  </td>
                  <td className="px-4 py-2"><button onClick={()=>checkIn(v._id)} className="bg-blue-600 text-white px-3 py-1 rounded">Check In</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!approved || approved.length === 0) && <div className="p-4 text-center text-gray-500">No approved visitors awaiting entry</div>}
        </div>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">Visitors Inside</h2>
        <div className="overflow-auto">
          <table className="min-w-full">
            <thead>
              <tr className="text-left">
                <th className="px-4 pb-2">Name</th>
                <th className="px-4 pb-2">Phone</th>
                <th className="px-4 pb-2">Flat</th>
                <th className="px-4 pb-2">Entry</th>
                <th className="px-4 pb-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {(inside || []).map((v) => (
                <tr key={v._id} className="odd:bg-gray-50">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{v.phone}</td>
                  <td className="px-4 py-2">{v.flatNo}</td>
                  <td className="px-4 py-2">{v.entryTime ? new Date(v.entryTime).toLocaleString() : '-'}</td>
                  <td className="px-4 py-2"><button onClick={()=>markExit(v._id)} className="bg-red-600 text-white px-3 py-1 rounded">Mark Exit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border rounded shadow p-4">
        <h2 className="text-lg font-bold mb-3">PIN Lookup</h2>
        <p className="text-sm text-gray-600 mb-4">Enter a 4-digit PIN code to fetch resident and visitor details</p>
        
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            className="flex-1 border rounded px-3 py-2 font-mono text-lg"
            placeholder="Enter 4-digit PIN (e.g., 1234)"
            value={pinLookup}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPinLookup(value);
              if (value.length !== 4) {
                setPinDetails(null);
              }
            }}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && pinLookup.length === 4) {
                lookupPin();
              }
            }}
            maxLength="4"
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              lookupPin(e);
            }}
            disabled={loadingPinLookup || pinLookup.length !== 4}
            className="bg-customGreen text-white px-6 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingPinLookup ? 'Looking up...' : 'Lookup'}
          </button>
          {pinDetails && (
            <button
              onClick={clearPinLookup}
              className="bg-gray-300 text-gray-700 px-4 py-2 rounded"
            >
              Clear
            </button>
          )}
        </div>

        {pinDetails && (
          <div className="border rounded-lg p-4 bg-blue-50">
            <h3 className="font-semibold text-lg mb-3 text-blue-900">PIN Details Found</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Flat No:</label>
                <p className="text-lg font-semibold">{pinDetails.flatNo}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Resident Name:</label>
                <p className="text-lg font-semibold">{pinDetails.residentName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Visitor Name:</label>
                <p className="text-lg font-semibold">{pinDetails.visitorName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">PIN Code:</label>
                <p className="text-lg font-mono font-bold text-blue-700">{pinDetails.code}</p>
              </div>
              {pinDetails.mobile && pinDetails.mobile !== 'N/A' && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Mobile:</label>
                  <p className="text-lg">{pinDetails.mobile}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-gray-600">Valid From:</label>
                <p className="text-lg">{pinDetails.validFrom ? new Date(pinDetails.validFrom).toLocaleDateString() : 'Always'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Valid To:</label>
                <p className="text-lg">{pinDetails.validTo ? new Date(pinDetails.validTo).toLocaleDateString() : 'Always'}</p>
              </div>
            </div>
            <div className="mt-4 p-3 bg-white rounded border border-blue-200">
              <p className="text-sm text-gray-700">
                <strong>Tip:</strong> You can use this PIN when registering the visitor by checking "Visitor has a PIN code" and entering the PIN. The visitor will be auto-approved.
              </p>
            </div>
          </div>
        )}

        {!pinDetails && pinLookup.length === 0 && (
          <div className="p-6 text-center text-gray-400 border-2 border-dashed rounded-lg">
            Enter a 4-digit PIN code above to lookup details
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardDashboard;
