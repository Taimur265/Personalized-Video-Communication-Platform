import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { recipientsApi } from '../services/api';
import { PlusIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';

const Recipients: React.FC = () => {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery(
    ['recipients', { search }],
    () => recipientsApi.list({ search: search || undefined, limit: 100 })
  );

  const recipients = data?.data?.data || [];

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const createMutation = useMutation(
    (data: any) => recipientsApi.create(data),
    {
      onSuccess: () => {
        toast.success('Recipient added!');
        queryClient.invalidateQueries('recipients');
        setShowModal(false);
        reset();
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.error || 'Failed to add recipient');
      },
    }
  );

  const onSubmit = (data: any) => {
    createMutation.mutate(data);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recipients</h1>
          <p className="mt-1 text-gray-600">
            Manage your recipient database
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center">
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Recipient
        </button>
      </div>

      {/* Search */}
      <div className="card mb-6">
        <div className="relative">
          <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search recipients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Recipients Table */}
      <div className="card">
        {isLoading ? (
          <p className="text-center py-8 text-gray-500">Loading...</p>
        ) : recipients.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Email</th>
                  <th className="text-left py-3 px-4">Company</th>
                  <th className="text-left py-3 px-4">Industry</th>
                  <th className="text-left py-3 px-4">Score</th>
                </tr>
              </thead>
              <tbody>
                {recipients.map((recipient: any) => (
                  <tr key={recipient.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <span className="font-medium">
                        {recipient.firstName} {recipient.lastName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{recipient.email}</td>
                    <td className="py-3 px-4">{recipient.company || '-'}</td>
                    <td className="py-3 px-4">{recipient.industry || '-'}</td>
                    <td className="py-3 px-4">
                      {recipient.engagementScore ? (
                        <span className={`px-2 py-1 rounded text-xs ${
                          recipient.engagementScore > 70 ? 'bg-green-100 text-green-800' :
                          recipient.engagementScore > 40 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {recipient.engagementScore}
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center py-8 text-gray-500">No recipients found</p>
        )}
      </div>

      {/* Add Recipient Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add Recipient</h3>
              <button onClick={() => setShowModal(false)}>
                <XMarkIcon className="w-5 h-5 text-gray-400" />
              </button>
            </div>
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
                <label className="block text-sm font-medium mb-1">Email *</label>
                <input
                  {...register('email', { required: 'Email is required' })}
                  type="email"
                  className="input"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message as string}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Company</label>
                <input {...register('company')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Job Title</label>
                <input {...register('jobTitle')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Industry</label>
                <input {...register('industry')} className="input" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isLoading} className="btn-primary">
                  {createMutation.isLoading ? 'Adding...' : 'Add Recipient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Recipients;
