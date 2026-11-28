'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToastStore } from '@/store/toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Address {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export default function AddressesPage() {
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const { data: addresses, isLoading } = useQuery({
    queryKey: ['user-addresses'],
    queryFn: async () => {
      const res = await api.get<{ data: Address[] }>('/users/me/addresses');
      return res.data.data;
    },
  });

  const addAddress = useMutation({
    mutationFn: () => api.post('/users/me/addresses', form),
    onSuccess: () => {
      setForm({ fullName: '', phone: '', addressLine1: '', city: '', state: '', pincode: '' });
      qc.invalidateQueries({ queryKey: ['user-addresses'] });
      showToast('Address added', 'success');
    },
    onError: () => showToast('Please enter a valid 10-digit phone and 6-digit pincode', 'error'),
  });

  const deleteAddress = useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/addresses/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user-addresses'] });
      showToast('Address removed', 'info');
    },
  });

  const setDefault = useMutation({
    mutationFn: (id: string) => api.patch(`/users/me/addresses/${id}/default`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user-addresses'] });
      showToast('Default address updated', 'success');
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Address Book</h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {isLoading ? (
            <p className="text-sm text-ink-secondary">Loading addresses...</p>
          ) : addresses && addresses.length > 0 ? (
            addresses.map((addr) => (
              <div key={addr.id} className="flex items-start justify-between border border-line-subtle bg-white p-5">
                <div className="text-sm">
                  <p className="font-semibold text-ink-primary">
                    {addr.fullName} · {addr.phone}
                    {addr.isDefault && (
                      <span className="ml-2 bg-brand-100 px-2 py-0.5 text-[10px] uppercase tracking-wider text-brand-700">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-ink-secondary">
                    {addr.addressLine1}, {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  {!addr.isDefault && (
                    <button
                      onClick={() => setDefault.mutate(addr.id)}
                      className="mt-2 text-xs text-brand-600 underline"
                    >
                      Set as Default
                    </button>
                  )}
                </div>
                <button
                  onClick={() => deleteAddress.mutate(addr.id)}
                  aria-label="Delete address"
                  className="text-ink-muted hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-ink-secondary">No saved addresses yet.</p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addAddress.mutate();
          }}
          className="space-y-3 border border-line-subtle bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">
            Add New Address
          </h2>
          <Input label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input label="Phone (10 digits)" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address Line 1" required value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Input label="State" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <Input label="Pincode" required value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          <Button type="submit" loading={addAddress.isPending} className="w-full">
            Save Address
          </Button>
        </form>
      </div>
    </div>
  );
}
