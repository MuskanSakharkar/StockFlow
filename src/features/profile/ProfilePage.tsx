import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, LogOut, Shield, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { useNavigate } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { user, profile, signOut, updateProfile } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const success = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
    });

    setIsSaving(false);
    if (success) {
      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your personal and contact details were saved successfully.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not update profile. Please try again.',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          User Profile &amp; Security
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your account credentials, contact phone, and security settings.
        </p>
      </div>

      <Card className="p-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            Account Information
          </CardTitle>
        </CardHeader>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl font-extrabold">
              {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                {profile?.full_name || 'Store Owner'}
              </h3>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <Input
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name"
          />

          <Input
            label="Email Address"
            defaultValue={user?.email || ''}
            disabled
            helperText="Account email cannot be modified directly"
          />

          <Input
            label="Contact Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
          />

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="danger"
              size="md"
              className="w-full sm:w-auto text-xs sm:text-sm font-medium justify-center"
              onClick={handleLogout}
              leftIcon={<LogOut className="w-4 h-4" />}
            >
              Sign Out
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full sm:w-auto text-xs sm:text-sm font-bold justify-center"
              isLoading={isSaving}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

