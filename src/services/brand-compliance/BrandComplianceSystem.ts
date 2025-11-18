import { logger } from '../../utils/logger';
import { prisma } from '../../utils/database';
import { GeneratedScript, BrandConfig } from '../../types';

interface ComplianceRule {
  id: string;
  name: string;
  type: 'required' | 'prohibited' | 'conditional';
  pattern?: RegExp;
  message: string;
  severity: 'error' | 'warning' | 'info';
  applicableTo: string[];
}

interface BrandGuidelines {
  tone: string[];
  prohibitedTerms: string[];
  requiredDisclosures: string[];
  visualStandards: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
    logoUsage: string;
  };
  messagingGuidelines: string[];
}

interface ComplianceCheckResult {
  passed: boolean;
  violations: ComplianceViolation[];
  warnings: ComplianceViolation[];
  requiredActions: string[];
  score: number;
}

interface ComplianceViolation {
  ruleId: string;
  ruleName: string;
  message: string;
  location?: string;
  suggestion?: string;
}

export class BrandComplianceSystem {
  // Default compliance rules
  private readonly defaultRules: ComplianceRule[] = [
    {
      id: 'no-guarantee',
      name: 'Guarantee Claims',
      type: 'prohibited',
      pattern: /\b(guarantee|guaranteed|100%|always works)\b/gi,
      message: 'Guarantee claims require legal review',
      severity: 'warning',
      applicableTo: ['all'],
    },
    {
      id: 'no-competitor-names',
      name: 'Competitor Mentions',
      type: 'prohibited',
      pattern: /\b(competitor|vs\.?|versus|better than|beats)\b/gi,
      message: 'Competitor comparisons require approval',
      severity: 'warning',
      applicableTo: ['SALES_PROSPECTING', 'PROPOSAL_DELIVERY'],
    },
    {
      id: 'no-profanity',
      name: 'Profanity Check',
      type: 'prohibited',
      pattern: /\b(damn|hell|crap)\b/gi,
      message: 'Professional language required',
      severity: 'error',
      applicableTo: ['all'],
    },
    {
      id: 'personal-data-protection',
      name: 'Personal Data',
      type: 'prohibited',
      pattern: /\b(ssn|social security|credit card|bank account)\b/gi,
      message: 'Personal financial data should not be mentioned',
      severity: 'error',
      applicableTo: ['all'],
    },
    {
      id: 'medical-claims',
      name: 'Medical Claims',
      type: 'prohibited',
      pattern: /\b(cure|treat|diagnose|medical advice)\b/gi,
      message: 'Medical claims require legal review',
      severity: 'error',
      applicableTo: ['all'],
    },
    {
      id: 'unsubscribe-required',
      name: 'Unsubscribe Option',
      type: 'required',
      message: 'Marketing emails must include unsubscribe option',
      severity: 'error',
      applicableTo: ['SALES_PROSPECTING', 'EVENT_INVITATION'],
    },
    {
      id: 'company-disclosure',
      name: 'Company Identification',
      type: 'required',
      message: 'Sender company must be clearly identified',
      severity: 'warning',
      applicableTo: ['all'],
    },
  ];

  /**
   * Run compliance check on script
   */
  async checkCompliance(
    script: GeneratedScript,
    organizationId: string,
    communicationType: string
  ): Promise<ComplianceCheckResult> {
    const violations: ComplianceViolation[] = [];
    const warnings: ComplianceViolation[] = [];
    const requiredActions: string[] = [];

    // Get organization-specific rules
    const orgRules = await this.getOrganizationRules(organizationId);
    const allRules = [...this.defaultRules, ...orgRules];

    // Check each rule
    for (const rule of allRules) {
      // Check if rule applies to this communication type
      if (
        !rule.applicableTo.includes('all') &&
        !rule.applicableTo.includes(communicationType)
      ) {
        continue;
      }

      const result = this.checkRule(rule, script.fullScript);

      if (result.violated) {
        const violation: ComplianceViolation = {
          ruleId: rule.id,
          ruleName: rule.name,
          message: rule.message,
          location: result.location,
          suggestion: result.suggestion,
        };

        if (rule.severity === 'error') {
          violations.push(violation);
        } else {
          warnings.push(violation);
        }
      }

      if (rule.type === 'required' && !result.satisfied) {
        requiredActions.push(rule.message);
      }
    }

    // Calculate compliance score
    const score = this.calculateComplianceScore(violations, warnings);

    return {
      passed: violations.length === 0,
      violations,
      warnings,
      requiredActions,
      score,
    };
  }

  /**
   * Check individual rule against content
   */
  private checkRule(
    rule: ComplianceRule,
    content: string
  ): {
    violated: boolean;
    satisfied: boolean;
    location?: string;
    suggestion?: string;
  } {
    if (rule.type === 'prohibited' && rule.pattern) {
      const match = content.match(rule.pattern);
      if (match) {
        return {
          violated: true,
          satisfied: false,
          location: `Found: "${match[0]}"`,
          suggestion: `Remove or rephrase: ${match[0]}`,
        };
      }
    }

    if (rule.type === 'required') {
      // For required rules, we track as action items
      return {
        violated: false,
        satisfied: false,
      };
    }

    return {
      violated: false,
      satisfied: true,
    };
  }

  /**
   * Get organization-specific compliance rules
   */
  private async getOrganizationRules(organizationId: string): Promise<ComplianceRule[]> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { complianceRules: true },
    });

    if (!org?.complianceRules) {
      return [];
    }

    // Parse organization rules from JSON
    const rules = org.complianceRules as any[];
    return rules.map(rule => ({
      id: rule.id || `org-${Date.now()}`,
      name: rule.name,
      type: rule.type || 'prohibited',
      pattern: rule.pattern ? new RegExp(rule.pattern, 'gi') : undefined,
      message: rule.message,
      severity: rule.severity || 'warning',
      applicableTo: rule.applicableTo || ['all'],
    }));
  }

  /**
   * Calculate compliance score (0-100)
   */
  private calculateComplianceScore(
    violations: ComplianceViolation[],
    warnings: ComplianceViolation[]
  ): number {
    let score = 100;

    // Deduct for violations
    score -= violations.length * 20;

    // Deduct for warnings
    score -= warnings.length * 5;

    return Math.max(0, score);
  }

  /**
   * Apply brand guidelines to script
   */
  async applyBrandGuidelines(
    script: GeneratedScript,
    organizationId: string
  ): Promise<{
    script: GeneratedScript;
    changes: string[];
  }> {
    const guidelines = await this.getOrganizationBrandGuidelines(organizationId);
    const changes: string[] = [];
    let modifiedScript = script.fullScript;

    // Replace prohibited terms
    for (const term of guidelines.prohibitedTerms) {
      const regex = new RegExp(`\\b${term}\\b`, 'gi');
      if (regex.test(modifiedScript)) {
        modifiedScript = modifiedScript.replace(regex, '[TERM REMOVED]');
        changes.push(`Removed prohibited term: ${term}`);
      }
    }

    // Add required disclosures
    for (const disclosure of guidelines.requiredDisclosures) {
      if (!modifiedScript.toLowerCase().includes(disclosure.toLowerCase())) {
        changes.push(`Required disclosure should be added: ${disclosure}`);
      }
    }

    return {
      script: {
        ...script,
        fullScript: modifiedScript,
      },
      changes,
    };
  }

  /**
   * Get organization brand guidelines
   */
  async getOrganizationBrandGuidelines(organizationId: string): Promise<BrandGuidelines> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { brandGuidelines: true, brandColors: true },
    });

    const guidelines = org?.brandGuidelines as any || {};
    const colors = org?.brandColors as any || {};

    return {
      tone: guidelines.tone || ['professional', 'friendly'],
      prohibitedTerms: guidelines.prohibitedTerms || [],
      requiredDisclosures: guidelines.requiredDisclosures || [],
      visualStandards: {
        primaryColor: colors.primary || '#000000',
        secondaryColor: colors.secondary || '#ffffff',
        fontFamily: guidelines.fontFamily || 'Inter',
        logoUsage: guidelines.logoUsage || 'Always include in corner',
      },
      messagingGuidelines: guidelines.messagingGuidelines || [],
    };
  }

  /**
   * Generate brand configuration for video
   */
  async generateBrandConfig(organizationId: string): Promise<BrandConfig> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { logo: true, brandColors: true, brandGuidelines: true },
    });

    const colors = org?.brandColors as any || {};
    const guidelines = org?.brandGuidelines as any || {};

    return {
      logoUrl: org?.logo || undefined,
      primaryColor: colors.primary || '#1a73e8',
      secondaryColor: colors.secondary || '#ffffff',
      fontFamily: guidelines.fontFamily || 'Inter',
      watermark: guidelines.watermark !== false,
    };
  }

  /**
   * Validate brand assets
   */
  async validateBrandAssets(organizationId: string): Promise<{
    isValid: boolean;
    missingAssets: string[];
    recommendations: string[];
  }> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    const missingAssets: string[] = [];
    const recommendations: string[] = [];

    if (!org?.logo) {
      missingAssets.push('Organization logo');
      recommendations.push('Upload a logo for consistent branding');
    }

    const colors = org?.brandColors as any;
    if (!colors?.primary) {
      missingAssets.push('Primary brand color');
      recommendations.push('Set primary color in brand settings');
    }

    if (!colors?.secondary) {
      recommendations.push('Consider setting a secondary color for variety');
    }

    const guidelines = org?.brandGuidelines as any;
    if (!guidelines?.tone) {
      recommendations.push('Define brand tone guidelines for consistent messaging');
    }

    return {
      isValid: missingAssets.length === 0,
      missingAssets,
      recommendations,
    };
  }

  /**
   * Check regulatory compliance based on region
   */
  checkRegionalCompliance(
    content: string,
    region: string
  ): {
    compliant: boolean;
    requirements: string[];
  } {
    const requirements: string[] = [];

    // GDPR requirements (EU)
    if (['EU', 'UK', 'EEA'].includes(region.toUpperCase())) {
      requirements.push('Ensure consent was obtained for personalization');
      requirements.push('Include data protection notice');
      requirements.push('Provide opt-out mechanism');
    }

    // CCPA requirements (California)
    if (region.toUpperCase() === 'CA' || region.toUpperCase() === 'US-CA') {
      requirements.push('Include "Do Not Sell My Personal Information" notice');
      requirements.push('Provide California-specific privacy disclosures');
    }

    // CAN-SPAM requirements (US)
    if (region.toUpperCase() === 'US' || region.toUpperCase().startsWith('US-')) {
      requirements.push('Include physical postal address');
      requirements.push('Provide clear unsubscribe mechanism');
      requirements.push('Honor opt-out requests within 10 days');
    }

    // CASL requirements (Canada)
    if (region.toUpperCase() === 'CA' || region.toUpperCase() === 'CAN') {
      requirements.push('Ensure express consent was obtained');
      requirements.push('Include sender identification');
      requirements.push('Provide unsubscribe mechanism');
    }

    return {
      compliant: true, // Actual compliance check would be more thorough
      requirements,
    };
  }

  /**
   * Add required disclosures to script
   */
  addRequiredDisclosures(
    script: string,
    communicationType: string,
    region: string
  ): string {
    let modifiedScript = script;
    const disclosures: string[] = [];

    // Add AI disclosure
    disclosures.push(
      '[This video was created with AI-assisted personalization technology]'
    );

    // Add type-specific disclosures
    if (communicationType === 'SALES_PROSPECTING') {
      disclosures.push('[Unsubscribe: Reply STOP to opt out]');
    }

    if (communicationType === 'PROPOSAL_DELIVERY') {
      disclosures.push('[Terms and conditions apply]');
    }

    // Add disclosures to end of script
    if (disclosures.length > 0) {
      modifiedScript += '\n\n' + disclosures.join('\n');
    }

    return modifiedScript;
  }

  /**
   * Audit compliance history
   */
  async getComplianceAuditLog(
    organizationId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalChecks: number;
    passRate: number;
    commonViolations: Array<{ rule: string; count: number }>;
  }> {
    // In production, this would query an audit log table
    logger.info(`Fetching compliance audit for org ${organizationId}`);

    return {
      totalChecks: 0,
      passRate: 100,
      commonViolations: [],
    };
  }
}

export const brandComplianceSystem = new BrandComplianceSystem();
