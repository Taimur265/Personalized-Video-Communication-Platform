import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { campaignsApi } from '../services/api';
import { PlayIcon, PauseIcon, ArrowPathIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';

const CampaignDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery(['campaign', id], () => campaignsApi.get(id!));
  const { data: analyticsData } = useQuery(['campaignAnalytics', id], () => campaignsApi.getAnalytics(id!));

  const campaign = data?.data?.data;
  const analytics = analyticsData?.data?.data;

  const generateMutation = useMutation(() => campaignsApi.generate(id!), {
    onSuccess: () => {
      toast.success('Video generation started!');
      queryClient.invalidateQueries(['campaign', id]);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to start generation');
    },
  });

  const sendMutation = useMutation(() => campaignsApi.send(id!), {
    onSuccess: () => {
      toast.success('Campaign sending started!');
      queryClient.invalidateQueries(['campaign', id]);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to send campaign');
    },
  });

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500">Loading...</div>;
  }

  if (!campaign) {
    return <div className="text-center py-12 text-gray-500">Campaign not found</div>;
  }

  const statusColors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-800',
    GENERATING: 'bg-yellow-100 text-yellow-800',
    READY: 'bg-green-100 text-green-800',
    SENDING: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-green-100 text-green-800',
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{campaign.name}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[campaign.status]}`}>
              {campaign.status}
            </span>
            <span className="text-sm text-gray-500">{campaign.type}</span>
          </div>
        </div>
        <div className="flex gap-3">
          {campaign.status === 'DRAFT' && (
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isLoading}
              className="btn-primary flex items-center"
            >
              <PlayIcon className="w-4 h-4 mr-2" />
              Generate Videos
            </button>
          )}
          {campaign.status === 'READY' && (
            <button
              onClick={() => sendMutation.mutate()}
              disabled={sendMutation.isLoading}
              className="btn-primary flex items-center"
            >
              <PaperAirplaneIcon className="w-4 h-4 mr-2" />
              Send Campaign
            </button>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500">Recipients</p>
          <p className="text-2xl font-bold">{campaign.totalRecipients}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Videos Generated</p>
          <p className="text-2xl font-bold">{campaign.videosGenerated}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Views</p>
          <p className="text-2xl font-bold">{analytics?.videosViewed || 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Click Rate</p>
          <p className="text-2xl font-bold">{analytics?.clickRate?.toFixed(1) || 0}%</p>
        </div>
      </div>

      {/* Recipients List */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Recipients</h3>
        {campaign.recipients?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Recipient</th>
                  <th className="text-left py-2">Company</th>
                  <th className="text-left py-2">Status</th>
                  <th className="text-left py-2">Video</th>
                </tr>
              </thead>
              <tbody>
                {campaign.recipients.map((cr: any) => (
                  <tr key={cr.id} className="border-b last:border-0">
                    <td className="py-3">
                      <div>
                        <p className="font-medium">{cr.recipient.firstName} {cr.recipient.lastName}</p>
                        <p className="text-gray-500">{cr.recipient.email}</p>
                      </div>
                    </td>
                    <td className="py-3">{cr.recipient.company || '-'}</td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        cr.status === 'GENERATED' ? 'bg-green-100 text-green-800' :
                        cr.status === 'GENERATING' ? 'bg-yellow-100 text-yellow-800' :
                        cr.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {cr.status}
                      </span>
                    </td>
                    <td className="py-3">
                      {cr.video?.videoUrl ? (
                        <a href={cr.video.videoUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                          View
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500">No recipients added yet</p>
        )}
      </div>
    </div>
  );
};

export default CampaignDetail;
