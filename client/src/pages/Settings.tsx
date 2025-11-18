import React from 'react';
import { useAuthStore } from '../stores/authStore';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const Settings: React.FC = () => {
  const { user } = useAuthStore();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      firstName: user?.firstName,
      lastName: user?.lastName,
      email: user?.email,
    },
  });

  const onSubmit = (data: any) => {
    // In production, call API to update profile
    toast.success('Settings saved!');
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-gray-600">
          Manage your account and organization settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Settings */}
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Profile</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">First Name</label>
                  <input {...register('firstName')} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last Name</label>
                  <input {...register('lastName')} className="input" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input {...register('email')} type="email" className="input" disabled />
              </div>
              <button type="submit" className="btn-primary">
                Save Changes
              </button>
            </form>
          </div>

          {/* Brand Settings */}
          <div className="card mt-6">
            <h3 className="text-lg font-semibold mb-4">Brand Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Organization Logo</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <p className="text-sm text-gray-500">
                    Drag and drop or click to upload
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Primary Color</label>
                  <input type="color" className="w-full h-10 rounded cursor-pointer" defaultValue="#2563eb" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Secondary Color</label>
                  <input type="color" className="w-full h-10 rounded cursor-pointer" defaultValue="#ffffff" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Organization Info */}
          <div className="card mb-6">
            <h3 className="text-lg font-semibold mb-4">Organization</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Name</p>
                <p className="font-medium">{user?.organization?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Plan</p>
                <p className="font-medium capitalize">{user?.organization?.subscriptionTier}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Video Quota</p>
                <p className="font-medium">
                  {user?.organization?.videosUsed} / {user?.organization?.videoQuota}
                </p>
              </div>
            </div>
          </div>

          {/* Integrations */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Integrations</h3>
            <div className="space-y-3">
              <button className="w-full text-left p-3 border rounded-lg hover:bg-gray-50">
                <p className="font-medium">Salesforce</p>
                <p className="text-sm text-gray-500">Not connected</p>
              </button>
              <button className="w-full text-left p-3 border rounded-lg hover:bg-gray-50">
                <p className="font-medium">HubSpot</p>
                <p className="text-sm text-gray-500">Not connected</p>
              </button>
              <button className="w-full text-left p-3 border rounded-lg hover:bg-gray-50">
                <p className="font-medium">Outreach</p>
                <p className="text-sm text-gray-500">Not connected</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
