import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { campaignsApi, templatesApi, recipientsApi } from '../services/api';
import { CheckIcon } from '@heroicons/react/24/outline';

const CAMPAIGN_TYPES = [
  { value: 'SALES_PROSPECTING', label: 'Sales Prospecting', description: 'Cold outreach to potential customers' },
  { value: 'POST_DEMO_FOLLOWUP', label: 'Post-Demo Follow-up', description: 'Follow up after product demonstrations' },
  { value: 'PROPOSAL_DELIVERY', label: 'Proposal Delivery', description: 'Deliver and present proposals' },
  { value: 'CUSTOMER_ONBOARDING', label: 'Customer Onboarding', description: 'Welcome new customers' },
  { value: 'HEALTH_CHECK', label: 'Health Check', description: 'Check in with existing customers' },
  { value: 'RENEWAL', label: 'Renewal', description: 'Renewal communication' },
  { value: 'INTERNAL_ANNOUNCEMENT', label: 'Internal Announcement', description: 'Company-wide announcements' },
  { value: 'CUSTOM', label: 'Custom', description: 'Custom communication type' },
];

const CampaignWizard: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm();

  const { data: templatesData } = useQuery('templates', () => templatesApi.list());
  const { data: recipientsData } = useQuery('recipients', () => recipientsApi.list({ limit: 100 }));

  const templates = templatesData?.data?.data || [];
  const recipients = recipientsData?.data?.data || [];

  const createMutation = useMutation(
    async (data: any) => {
      const campaign = await campaignsApi.create(data);
      if (selectedRecipients.length > 0) {
        await campaignsApi.addRecipients(campaign.data.data.id, selectedRecipients);
      }
      return campaign.data.data;
    },
    {
      onSuccess: (campaign) => {
        toast.success('Campaign created successfully!');
        navigate(`/campaigns/${campaign.id}`);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.error || 'Failed to create campaign');
      },
    }
  );

  const onSubmit = (data: any) => {
    createMutation.mutate(data);
  };

  const toggleRecipient = (id: string) => {
    setSelectedRecipients(prev =>
      prev.includes(id)
        ? prev.filter(r => r !== id)
        : [...prev, id]
    );
  };

  const steps = [
    { number: 1, name: 'Campaign Type' },
    { number: 2, name: 'Details' },
    { number: 3, name: 'Recipients' },
    { number: 4, name: 'Review' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create Campaign</h1>
        <p className="mt-1 text-gray-600">
          Set up a new personalized video campaign
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center">
          {steps.map((s, index) => (
            <React.Fragment key={s.number}>
              <div className={`flex items-center ${step >= s.number ? 'text-primary-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step > s.number ? 'bg-primary-600 text-white' :
                  step === s.number ? 'border-2 border-primary-600' :
                  'border-2 border-gray-300'
                }`}>
                  {step > s.number ? <CheckIcon className="w-5 h-5" /> : s.number}
                </div>
                <span className="ml-2 text-sm font-medium">{s.name}</span>
              </div>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-4 ${step > s.number ? 'bg-primary-600' : 'bg-gray-300'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Step 1: Campaign Type */}
        {step === 1 && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Select Campaign Type</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CAMPAIGN_TYPES.map((type) => (
                <label
                  key={type.value}
                  className={`p-4 border rounded-lg cursor-pointer hover:border-primary-500 ${
                    watch('type') === type.value ? 'border-primary-500 bg-primary-50' : 'border-gray-200'
                  }`}
                >
                  <input
                    {...register('type', { required: 'Campaign type is required' })}
                    type="radio"
                    value={type.value}
                    className="sr-only"
                  />
                  <div className="font-medium text-gray-900">{type.label}</div>
                  <div className="text-sm text-gray-500">{type.description}</div>
                </label>
              ))}
            </div>
            {errors.type && (
              <p className="mt-2 text-sm text-red-600">{errors.type.message as string}</p>
            )}
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!watch('type')}
                className="btn-primary"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Campaign Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Campaign Name
                </label>
                <input
                  {...register('name', { required: 'Name is required' })}
                  className="input"
                  placeholder="e.g., Q4 Sales Outreach"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message as string}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (optional)
                </label>
                <textarea
                  {...register('description')}
                  className="input"
                  rows={3}
                  placeholder="Describe your campaign..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Template (optional)
                </label>
                <select {...register('templateId')} className="input">
                  <option value="">No template</option>
                  {templates.map((template: any) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={!watch('name')}
                className="btn-primary"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Recipients */}
        {step === 3 && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Select Recipients</h2>
            <p className="text-sm text-gray-600 mb-4">
              {selectedRecipients.length} recipients selected
            </p>
            <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg">
              {recipients.map((recipient: any) => (
                <label
                  key={recipient.id}
                  className={`flex items-center p-3 border-b last:border-b-0 cursor-pointer hover:bg-gray-50 ${
                    selectedRecipients.includes(recipient.id) ? 'bg-primary-50' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedRecipients.includes(recipient.id)}
                    onChange={() => toggleRecipient(recipient.id)}
                    className="rounded border-gray-300 text-primary-600 mr-3"
                  />
                  <div>
                    <div className="font-medium text-gray-900">
                      {recipient.firstName} {recipient.lastName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {recipient.email} {recipient.company && `• ${recipient.company}`}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="btn-primary">
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Review Campaign</h2>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Campaign Type:</span>
                    <p className="font-medium">{watch('type')}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Campaign Name:</span>
                    <p className="font-medium">{watch('name')}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Recipients:</span>
                    <p className="font-medium">{selectedRecipients.length}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Template:</span>
                    <p className="font-medium">
                      {watch('templateId')
                        ? templates.find((t: any) => t.id === watch('templateId'))?.name
                        : 'None'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => setStep(3)} className="btn-secondary">
                Back
              </button>
              <button
                type="submit"
                disabled={createMutation.isLoading}
                className="btn-primary"
              >
                {createMutation.isLoading ? 'Creating...' : 'Create Campaign'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default CampaignWizard;
