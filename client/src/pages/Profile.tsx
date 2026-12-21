import { useState, useEffect } from 'react';
import { User, MapPin, Save, RotateCcw, Trash2, Edit2, Plus, Star } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { useAuthStore } from '../store/authStore.tsx';
import { useLanguageStore } from '../store/languageStore';
import { cn } from '../lib/utils';
import type { Language, Address } from '@maharaja-brands/shared';

export function Profile() {
  const { language } = useLanguageStore();
  const { user, logout } = useAuthStore();
  const lang = language as Language;

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'orders'>('profile');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<{ name: string; email: string; language: Language }>({ name: '', email: '', language: 'ta' });
  const [, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressForm, setAddressForm] = useState<Address>({
    type: 'home',
    name: '',
    phone: '',
    line1: '',
    line2: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    coordinates: undefined,
    isDefault: false,
    createdAt: new Date(),
  });
  const [deletingAddressId, setDeletingAddressId] = useState<string | null>(null);
  const [, setError] = useState<string | null>(null);
  const [, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const t = {
    ta: {
      title: 'எனது சுயவிவரம்',
      profile: 'தகவல்',
      addresses: 'முகவரிகள்',
      orders: 'ஆர்டர்கள்',
      editProfile: 'தகவலை திருத்து',
      save: 'சேமி',
      cancel: 'ரத்து',
      edit: 'திருத்து',
      addAddress: 'முகவரி சேர்க்க',
      addressName: 'பெயர்',
      phone: 'தொலைபேசி',
      addressLine1: 'முகவரி வரிசை 1',
      addressLine2: 'முகவரி வரிசை 2',
      landmark: 'அருகில் உள்ள மாபம்',
      city: 'நகரம்',
      state: 'மாநிலம்',
      pincode: 'பின்கோடு',
      addressType: 'முகவரி வகை',
      home: 'வீடு',
      work: 'வேலை',
      other: 'மற்றவை',
      isDefault: 'இயல்பு முகவரியாக வை',
      saveAddress: 'முகவரியை சேமி',
      deleteConfirm: 'இந்த முகவரியை நீக்க நீங்கள் உறுதியாக இருக்கிறீர்களா?',
      noAddresses: 'சேமிக்கப்பட்ட முகவரிகள் இல்லை',
      addFirstAddress: 'உங்கள் முதல் முகவரியை சேர்க்கவும்',
      saved: 'வெற்றிகரமாக சேமிக்கப்பட்டது',
      deleted: 'வெற்றிகரமாக நீக்கப்பட்டது',
      error: 'செயலாக்கத்தில் பிழை',
      logout: 'வெளியேறு',
      logoutConfirm: 'நீங்கள் வெளியேற விரும்புகிறீர்களா?',
    },
    en: {
      title: 'My Profile',
      profile: 'Profile',
      addresses: 'Addresses',
      orders: 'Orders',
      editProfile: 'Edit Profile',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      addAddress: 'Add Address',
      addressName: 'Name',
      phone: 'Phone',
      addressLine1: 'Address Line 1',
      addressLine2: 'Address Line 2',
      landmark: 'Landmark',
      city: 'City',
      state: 'State',
      pincode: 'Pincode',
      addressType: 'Address Type',
      home: 'Home',
      work: 'Work',
      other: 'Other',
      isDefault: 'Set as default',
      saveAddress: 'Save Address',
      deleteConfirm: 'Are you sure you want to delete this address?',
      noAddresses: 'No saved addresses',
      addFirstAddress: 'Add your first address',
      saved: 'Saved successfully',
      deleted: 'Deleted successfully',
      error: 'An error occurred',
      logout: 'Logout',
      logoutConfirm: 'Are you sure you want to logout?',
    },
  }[lang];

  useEffect(() => {
    if (!editing) {
      setEditForm({ name: user?.name || '', email: user?.email || '', language: (user?.language as Language) || 'ta' });
    }
  }, [user, editing]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await useAuthStore.getState().updateProfile({
        name: editForm.name,
        email: editForm.email,
        language: editForm.language,
      });
      setEditing(false);
      setSuccess(t.saved);
    } catch (error) {
      setError(t.error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async () => {
    setSaving(true);
    try {
      if (editingAddress) {
        await useAuthStore.getState().updateAddress(editingAddress.id!, addressForm);
      } else {
        await useAuthStore.getState().addAddress(addressForm);
      }
      setShowAddressModal(false);
      setEditingAddress(null);
      setAddressForm({ type: 'home', name: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pincode: '', isDefault: false, createdAt: new Date() });
      setSuccess(t.saved);
    } catch (error) {
      setError(t.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async () => {
    if (!deletingAddressId) return;
    setSaving(true);
    try {
      await useAuthStore.getState().deleteAddress(deletingAddressId);
      setDeletingAddressId(null);
      setSuccess(t.deleted);
    } catch (error) {
      setError(t.error);
    } finally {
      setSaving(false);
    }
  };

  void handleSaveAddress;
  void handleDeleteAddress;
  void AddressModal;
  void DeleteConfirmModal;

  const handleSetDefault = async (id: string) => {
    try {
      await useAuthStore.getState().setDefaultAddress(id);
      setSuccess(t.saved);
    } catch (error) {
      setError(t.error);
    }
  };

  const openAddressModal = (address?: Address) => {
    if (address) {
      setEditingAddress(address);
      setAddressForm({
        type: address.type,
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2 || '',
        landmark: address.landmark || '',
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        coordinates: address.coordinates,
        isDefault: address.isDefault,
        createdAt: address.createdAt,
      });
    } else {
      setEditingAddress(null);
      setAddressForm({ type: 'home', name: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pincode: '', isDefault: false, createdAt: new Date() });
    }
    setShowAddressModal(true);
  };

  const handleLogout = async () => {
    if (confirm(t.logoutConfirm)) {
      await logout();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-8 lg:py-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="heading-2 text-primary">{t.title}</h1>
              <p className="text-text-muted mt-1">{language === 'ta' ? 'உங்கள் கணக்கு மற்றும் விருப்பங்களைப் பராமரிக்கவும்' : 'Manage your account and preferences'}</p>
            </div>
          </div>

          <div className="border-b border-border-color mb-6">
            <nav className="flex gap-1" role="tablist">
              {[
                { key: 'profile', label: t.profile, icon: <User className="w-4 h-4" /> },
                { key: 'addresses', label: t.addresses, icon: <MapPin className="w-4 h-4" /> },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key as any); setEditing(false); }}
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 rounded-t-xl font-medium text-sm transition-colors',
                    activeTab === tab.key
                      ? 'bg-primary text-white'
                      : 'text-text-muted hover:bg-gray-50'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {activeTab === 'profile' && (
            <div className="card p-6 lg:p-8 space-y-6">
              {!editing ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-10 h-10 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-text-main">{user?.name || (language === 'ta' ? 'பெயர் இல்லை' : 'No name')}</h3>
                      <p className="text-text-muted">{user?.phone}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-sm text-text-muted">{language === 'ta' ? 'மின்னஞ்சல்' : 'Email'}</p>
                      <p className="font-medium">{user?.email || (language === 'ta' ? 'இல்லை' : 'Not set')}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-sm text-text-muted">{language === 'ta' ? 'மொழி' : 'Language'}</p>
                      <p className="font-medium capitalize">{user?.language === 'ta' ? 'தமிழ்' : 'English'}</p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-border-color">
                    <Button onClick={() => setEditing(true)} variant="outline">
                      <Edit2 className="w-4 h-4 mr-1" />
                      {t.editProfile}
                    </Button>
                    <Button variant="outline" onClick={handleLogout} className="ml-2 text-red-600 border-red-300 hover:bg-red-50">
                      <RotateCcw className="w-4 h-4 mr-1" />
                      {t.logout}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-text-main">{t.editProfile}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label={language === 'ta' ? 'பெயர்' : 'Name'}
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={language === 'ta' ? 'உங்கள் பெயர்' : 'Your name'}
                    />
                    <Input
                      label={language === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                      placeholder={language === 'ta' ? 'email@example.com' : 'email@example.com'}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-main mb-2">{language === 'ta' ? 'மொழி' : 'Language'}</label>
                    <select
                      value={editForm.language}
                      onChange={(e) => setEditForm(prev => ({ ...prev, language: e.target.value as Language }))}
                      className="w-full px-4 py-3 border-2 border-border-color rounded-xl text-text-main focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                    >
                      <option value="ta">தமிழ்</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button onClick={handleSaveProfile} loading={saving}>
                      <Save className="w-4 h-4 mr-1" />
                      {t.save}
                    </Button>
                    <Button variant="outline" onClick={() => setEditing(false)}>
                      {t.cancel}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="heading-3 text-primary">{t.addresses}</h2>
                <Button onClick={() => openAddressModal()} size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  {t.addAddress}
                </Button>
              </div>

              {user?.addresses?.length === 0 ? (
                <div className="card p-8 text-center">
                  <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-semibold text-text-main mb-2">{t.noAddresses}</h3>
                  <p className="text-text-muted mb-4">{t.addFirstAddress}</p>
                  <Button onClick={() => openAddressModal()} size="lg">
                    <Plus className="w-5 h-5 mr-1" />
                    {t.addAddress}
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {user?.addresses.map((address) => (
                    <article key={address.id} className="card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-text-main">{address.name}</span>
                            {address.isDefault && <Badge variant="primary" size="sm">{language === 'ta' ? 'இயல்பு' : 'Default'}</Badge>}
                            <Badge variant="outline" size="sm">{address.type === 'home' ? (language === 'ta' ? 'வீடு' : 'Home') : address.type === 'work' ? (language === 'ta' ? 'வேலை' : 'Work') : (language === 'ta' ? 'மற்றவை' : 'Other')}</Badge>
                          </div>
                          <p className="text-sm text-text-muted mt-1">{address.line1}{address.line2 ? `, ${address.line2}` : ''}{address.landmark ? `, ${address.landmark}` : ''}, {address.city}, {address.state} - {address.pincode}</p>
                          <p className="text-sm text-text-muted mt-1">{address.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!address.isDefault && address.id && (
                          <Button variant="outline" size="sm" onClick={() => handleSetDefault(address.id!)} className="whitespace-nowrap">
                            <Star className="w-4 h-4 mr-1" />
                            {language === 'ta' ? 'இயல்பாக்கு' : 'Set Default'}
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => openAddressModal(address)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-50" onClick={() => { setDeletingAddressId(address.id || null); }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  </div>
);
}

function AddressModal({ isOpen, onClose, editingAddress, addressForm, setAddressForm, saving, handleSaveAddress, t, language }: {
  isOpen: boolean;
  onClose: () => void;
  editingAddress: Address | null;
  addressForm: Address;
  setAddressForm: React.Dispatch<React.SetStateAction<Address>>;
  saving: boolean;
  handleSaveAddress: () => Promise<void>;
  t: Record<string, string>;
  language: Language;
}) {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingAddress ? (language === 'ta' ? 'முகவரியை திருத்து' : 'Edit Address') : (language === 'ta' ? 'முகவரி சேர்க்க' : 'Add Address')}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t.addressName}
            value={addressForm.name}
            onChange={(e) => setAddressForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder={t.addressName}
            required
          />
          <Input
            label={t.phone}
            type="tel"
            value={addressForm.phone}
            onChange={(e) => setAddressForm(prev => ({ ...prev, phone: e.target.value }))}
            placeholder={t.phone}
            required
          />
        </div>
        <Input
          label={t.addressLine1}
          value={addressForm.line1}
          onChange={(e) => setAddressForm(prev => ({ ...prev, line1: e.target.value }))}
          placeholder={t.addressLine1}
          required
        />
        <Input
          label={t.addressLine2}
          value={addressForm.line2}
          onChange={(e) => setAddressForm(prev => ({ ...prev, line2: e.target.value }))}
          placeholder={t.addressLine2}
        />
        <Input
          label={t.landmark}
          value={addressForm.landmark}
          onChange={(e) => setAddressForm(prev => ({ ...prev, landmark: e.target.value }))}
          placeholder={t.landmark}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label={t.city}
            value={addressForm.city}
            onChange={(e) => setAddressForm(prev => ({ ...prev, city: e.target.value }))}
            placeholder={t.city}
            required
          />
          <Input
            label={t.state}
            value={addressForm.state}
            onChange={(e) => setAddressForm(prev => ({ ...prev, state: e.target.value }))}
            placeholder={t.state}
            required
          />
          <Input
            label={t.pincode}
            value={addressForm.pincode}
            onChange={(e) => setAddressForm(prev => ({ ...prev, pincode: e.target.value }))}
            placeholder={t.pincode}
            maxLength={6}
            required
          />
        </div>
        <div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={addressForm.isDefault}
              onChange={(e) => setAddressForm(prev => ({ ...prev, isDefault: e.target.checked }))}
              className="w-4 h-4 text-primary border-border-color rounded focus:ring-primary"
            />
            <span className="text-sm text-text-main">{t.isDefault}</span>
          </label>
        </div>
      </div>
      <div className="modal-footer">
        <Button variant="outline" onClick={onClose}>{t.cancel}</Button>
        <Button onClick={handleSaveAddress} loading={saving}>{t.saveAddress}</Button>
      </div>
    </Modal>
  );
}

function DeleteConfirmModal({ isOpen, onClose, onConfirm, loading, t, language }: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
  t: Record<string, string>;
  language: Language;
}) {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={language === 'ta' ? 'முகவரியை நீக்க உறுதிப்படுத்தவும்' : 'Delete Address'}>
      <p className="text-text-main">{t.deleteConfirm}</p>
      <div className="modal-footer">
        <Button variant="outline" onClick={onClose}>{t.cancel}</Button>
        <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-50" onClick={onConfirm} loading={loading}>{t.saveAddress}</Button>
      </div>
    </Modal>
  );
}

export default Profile;