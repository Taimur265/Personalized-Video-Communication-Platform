import { Request } from 'express';
import { User, Organization } from '@prisma/client';

// Extended Express Request with auth info
export interface AuthRequest extends Request {
  user?: User & { organization: Organization };
  organizationId?: string;
}

// Recipient Intelligence Types
export interface RecipientProfile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  jobTitle?: string;
  industry?: string;
  customFields?: Record<string, any>;
  interactionHistory?: InteractionEvent[];
  preferences?: RecipientPreferences;
  engagementScore?: number;
  contextualInsights?: ContextualInsight[];
}

export interface InteractionEvent {
  type: string;
  date: Date;
  details?: Record<string, any>;
  sentiment?: string;
}

export interface RecipientPreferences {
  preferredContactTime?: string;
  preferredChannel?: string;
  interests?: string[];
  communicationStyle?: string;
}

export interface ContextualInsight {
  type: string;
  content: string;
  relevance: number;
  source?: string;
}

// Communication Context Types
export interface CommunicationContext {
  type: CommunicationTypeEnum;
  purpose: string;
  tone: ToneType;
  urgency: UrgencyLevel;
  personalityStyle: PersonalityStyle;
  contentStructure: ContentStructure;
  callToAction?: CallToAction;
}

export type CommunicationTypeEnum =
  | 'SALES_PROSPECTING'
  | 'POST_DEMO_FOLLOWUP'
  | 'PROPOSAL_DELIVERY'
  | 'CUSTOMER_ONBOARDING'
  | 'HEALTH_CHECK'
  | 'RENEWAL'
  | 'INTERNAL_ANNOUNCEMENT'
  | 'EVENT_INVITATION'
  | 'THANK_YOU'
  | 'CUSTOM';

export type ToneType = 'formal' | 'professional' | 'friendly' | 'casual' | 'urgent';
export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';
export type PersonalityStyle = 'enthusiastic' | 'authoritative' | 'empathetic' | 'analytical';

export interface ContentStructure {
  openingStyle: string;
  bodyStructure: string[];
  closingStyle: string;
  maxDuration: number; // in seconds
}

export interface CallToAction {
  primary: string;
  secondary?: string;
  urgency?: string;
}

// Personalization Strategy Types
export interface PersonalizationStrategy {
  recipientId: string;
  elements: PersonalizationElement[];
  dataPoints: DataPoint[];
  socialProof?: SocialProofElement[];
  visualCustomizations: VisualCustomization[];
}

export interface PersonalizationElement {
  type: PersonalizationElementType;
  content: string;
  placement: string;
  priority: number;
}

export type PersonalizationElementType =
  | 'name_mention'
  | 'company_reference'
  | 'industry_insight'
  | 'role_specific'
  | 'interaction_reference'
  | 'social_proof'
  | 'pain_point'
  | 'custom_field';

export interface DataPoint {
  field: string;
  value: any;
  source: string;
  confidence: number;
}

export interface SocialProofElement {
  type: 'case_study' | 'testimonial' | 'stat' | 'logo';
  content: string;
  relevance: number;
}

export interface VisualCustomization {
  type: 'logo' | 'background' | 'chart' | 'image' | 'text_overlay';
  content: string;
  position?: string;
  timing?: { start: number; end: number };
}

// Script Generation Types
export interface GeneratedScript {
  id: string;
  recipientId: string;
  fullScript: string;
  segments: ScriptSegment[];
  totalDuration: number;
  personalizations: PersonalizationElement[];
  metadata: ScriptMetadata;
}

export interface ScriptSegment {
  id: string;
  type: 'intro' | 'body' | 'social_proof' | 'cta' | 'outro';
  content: string;
  duration: number;
  visualCues?: string[];
  transitions?: string;
}

export interface ScriptMetadata {
  wordCount: number;
  readingLevel: string;
  sentiment: string;
  keyPhrases: string[];
  complianceFlags?: string[];
}

// Video Generation Types
export interface VideoGenerationRequest {
  campaignId: string;
  recipientId: string;
  script: GeneratedScript;
  visualConfig: VisualConfig;
  presenterConfig: PresenterConfig;
  brandConfig: BrandConfig;
}

export interface VisualConfig {
  resolution: string;
  aspectRatio: string;
  backgroundColor?: string;
  customizations: VisualCustomization[];
}

export interface PresenterConfig {
  type: 'AI_AVATAR' | 'REAL_PERSON' | 'VOICE_ONLY' | 'ANIMATED';
  avatarId?: string;
  voiceId?: string;
  style?: string;
}

export interface BrandConfig {
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  watermark?: boolean;
}

// Delivery Types
export interface DeliveryConfig {
  method: 'email' | 'sms' | 'slack' | 'teams' | 'api';
  scheduledTime?: Date;
  timezone?: string;
  subject?: string;
  previewText?: string;
  callToActionUrl?: string;
  trackingEnabled: boolean;
}

export interface DeliveryResult {
  success: boolean;
  deliveryId?: string;
  timestamp: Date;
  error?: string;
}

// Analytics Types
export interface VideoAnalytics {
  videoId: string;
  views: number;
  uniqueViews: number;
  avgWatchTime: number;
  avgWatchPercentage: number;
  clicks: number;
  clickThroughRate: number;
  engagementScore: number;
  heatmap?: WatchHeatmap[];
}

export interface WatchHeatmap {
  timestamp: number;
  viewCount: number;
  dropOffRate: number;
}

export interface CampaignAnalytics {
  campaignId: string;
  totalRecipients: number;
  videosGenerated: number;
  videosSent: number;
  deliveryRate: number;
  viewRate: number;
  avgWatchTime: number;
  clickThroughRate: number;
  conversionRate?: number;
  topPerformingPersonalizations: string[];
}

// Integration Types
export interface IntegrationConfig {
  type: string;
  credentials: Record<string, string>;
  settings: Record<string, any>;
  fieldMappings?: FieldMapping[];
}

export interface FieldMapping {
  sourceField: string;
  targetField: string;
  transform?: string;
}

export interface SyncResult {
  success: boolean;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  errors?: string[];
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: PaginationInfo;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Job Queue Types
export interface VideoGenerationJob {
  id: string;
  campaignId: string;
  recipientId: string;
  priority: number;
  attempts: number;
  maxAttempts: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}
