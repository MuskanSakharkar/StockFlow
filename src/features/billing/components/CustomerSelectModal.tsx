import React, { useState, useEffect } from 'react';
import {
  User,
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  FileText,
  Check,
  Building,
  UserCheck,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Customer } from '../../../types';
import { customersService } from '../../../services/supabase/customersService';
import { useCartStore } from '../../../stores/cartStore';
import { useUIStore } from '../../../stores/uiStore';

interface CustomerSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  shopId: string;
}

export const CustomerSelectModal: React.FC<CustomerSelectModalProps> = ({
  isOpen,
  onClose,
  shopId,
}) => {
  const { customer, setCustomer } = useCartStore();
  const { addToast } = useUIStore();

  const [activeTab, setActiveTab] = useState<'existing' | 'new'>('existing');
  const [searchQuery, setSearchQuery] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // New Customer Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && shopId) {
      setIsLoading(true);
      customersService
        .getCustomers(shopId, searchQuery)
        .then(setCustomers)
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, shopId, searchQuery]);

  const handleSelectCustomer = (selected: Customer) => {
    setCustomer(selected);
    addToast({
      type: 'success',
      title: 'Customer Selected',
      message: `${selected.name} attached to active bill.`,
      duration: 2000,
    });
    onClose();
  };

  const handleSetWalkIn = () => {
    setCustomer(null);
    addToast({
      type: 'info',
      title: 'Walk-in Customer',
      message: 'Bill set to default walk-in customer.',
      duration: 2000,
    });
    onClose();
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast({
        type: 'error',
        title: 'Name Required',
        message: 'Please enter the customer name.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const newCust = await customersService.createCustomer(shopId, {
        name,
        phone,
        email,
        address,
        gstin,
        notes,
      });

      setCustomer(newCust);
      addToast({
        type: 'success',
        title: 'Customer Created',
        message: `"${newCust.name}" was saved and attached to the bill.`,
      });
      onClose();
    } catch (err: any) {
      console.error('Error creating customer:', err);
      addToast({
        type: 'error',
        title: 'Failed to Save Customer',
        message: err.message || 'Database error occurred.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">Customer Selection</span>
            <p className="text-[11px] text-slate-500 font-normal">Attach customer info for GST invoicing &amp; records</p>
          </div>
        </div>
      }
      maxWidth="md"
    >
      <div className="space-y-4 pt-1">
        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('existing')}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'existing'
                ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Existing Customers ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('new')}
            className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'new'
                ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Customer</span>
          </button>
        </div>

        {activeTab === 'existing' ? (
          <div className="space-y-3">
            {/* Quick Walk-in Option */}
            <div
              onClick={handleSetWalkIn}
              className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                !customer
                  ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-bold">
                  W
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Walk-in Customer (Default)
                  </div>
                  <div className="text-[10px] text-slate-400">Standard counter retail sale</div>
                </div>
              </div>
              {!customer && <Check className="w-4 h-4 text-blue-600" />}
            </div>

            {/* Search Input */}
            <Input
              placeholder="Search by customer name, phone, or GSTIN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
              className="text-xs py-2"
            />

            {/* Customers List */}
            <div className="max-h-[240px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 space-y-1 pr-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading customers...</div>
              ) : customers.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No registered customers found. Switch to "New Customer" to register one.
                </div>
              ) : (
                customers.map((c) => {
                  const isSelected = customer?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleSelectCustomer(c)}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{c.name}</span>
                          {c.gstin && (
                            <span className="text-[9px] font-mono bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 px-1.5 py-0.2 rounded">
                              GSTIN
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-3 mt-0.5">
                          {c.phone && <span>📞 {c.phone}</span>}
                          {c.email && <span>✉️ {c.email}</span>}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* New Customer Form */
          <form onSubmit={handleCreateCustomer} className="space-y-3">
            <Input
              label="Customer Full Name *"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              leftIcon={<User className="w-4 h-4" />}
              className="text-xs"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Phone Number"
                placeholder="e.g. +91 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftIcon={<Phone className="w-4 h-4" />}
                className="text-xs"
              />
              <Input
                label="Email"
                type="email"
                placeholder="e.g. rahul@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                className="text-xs"
              />
            </div>
            <Input
              label="GSTIN Number (Optional)"
              placeholder="e.g. 27ABCDE1234F1Z5"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              leftIcon={<Building className="w-4 h-4" />}
              className="text-xs font-mono"
            />
            <Input
              label="Billing Address (Optional)"
              placeholder="Street address, city, pin code"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              leftIcon={<MapPin className="w-4 h-4" />}
              className="text-xs"
            />
            <Input
              label="Customer Notes"
              placeholder="Special customer remarks or instructions"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              leftIcon={<FileText className="w-4 h-4" />}
              className="text-xs"
            />

            <div className="pt-2 flex gap-2">
              <Button type="button" variant="outline" className="flex-1 text-xs" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1 text-xs font-bold"
                disabled={isSaving || !name.trim()}
              >
                {isSaving ? 'Saving...' : 'Save & Select'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
