import { logger } from '../../utils/logger';
import {
  VisualCustomization,
  VisualConfig,
  BrandConfig,
  RecipientProfile,
  GeneratedScript,
} from '../../types';

interface VisualAsset {
  type: string;
  url: string;
  position: string;
  size: { width: number; height: number };
  timing: { start: number; end: number };
  animation?: string;
  opacity?: number;
}

interface VisualTimeline {
  duration: number;
  assets: VisualAsset[];
  transitions: Transition[];
  backgroundConfig: BackgroundConfig;
}

interface Transition {
  timestamp: number;
  type: string;
  duration: number;
}

interface BackgroundConfig {
  type: 'solid' | 'gradient' | 'image' | 'video';
  value: string;
  blur?: number;
}

export class VisualPersonalizationController {
  private readonly defaultResolutions = {
    '1080p': { width: 1920, height: 1080 },
    '720p': { width: 1280, height: 720 },
    '480p': { width: 854, height: 480 },
    'square': { width: 1080, height: 1080 },
    'vertical': { width: 1080, height: 1920 },
  };

  /**
   * Generate visual configuration for video
   */
  generateVisualConfig(
    script: GeneratedScript,
    customizations: VisualCustomization[],
    brandConfig: BrandConfig
  ): VisualConfig {
    return {
      resolution: '1080p',
      aspectRatio: '16:9',
      backgroundColor: brandConfig.primaryColor || '#ffffff',
      customizations: this.processCustomizations(customizations, script, brandConfig),
    };
  }

  /**
   * Build complete visual timeline for video rendering
   */
  buildVisualTimeline(
    script: GeneratedScript,
    visualConfig: VisualConfig,
    brandConfig: BrandConfig
  ): VisualTimeline {
    const assets: VisualAsset[] = [];
    const transitions: Transition[] = [];
    let currentTime = 0;

    // Add brand watermark if enabled
    if (brandConfig.watermark && brandConfig.logoUrl) {
      assets.push({
        type: 'logo',
        url: brandConfig.logoUrl,
        position: 'bottom-right',
        size: { width: 100, height: 50 },
        timing: { start: 0, end: script.totalDuration },
        opacity: 0.7,
      });
    }

    // Process customizations into assets
    for (const customization of visualConfig.customizations) {
      const asset = this.customizationToAsset(customization, script.totalDuration);
      if (asset) {
        assets.push(asset);
      }
    }

    // Add segment-based visuals
    for (const segment of script.segments) {
      // Add transition at segment start
      transitions.push({
        timestamp: currentTime,
        type: segment.transitions || 'smooth',
        duration: 0.5,
      });

      // Add visual cues
      if (segment.visualCues) {
        for (const cue of segment.visualCues) {
          const cueAsset = this.visualCueToAsset(cue, currentTime, segment.duration);
          if (cueAsset) {
            assets.push(cueAsset);
          }
        }
      }

      currentTime += segment.duration;
    }

    // Configure background
    const backgroundConfig = this.generateBackgroundConfig(visualConfig, brandConfig);

    return {
      duration: script.totalDuration,
      assets,
      transitions,
      backgroundConfig,
    };
  }

  /**
   * Process customizations with brand constraints
   */
  private processCustomizations(
    customizations: VisualCustomization[],
    script: GeneratedScript,
    brandConfig: BrandConfig
  ): VisualCustomization[] {
    return customizations.map(custom => {
      // Apply brand color to text overlays
      if (custom.type === 'text_overlay') {
        return {
          ...custom,
          content: custom.content,
          // Brand styling will be applied during rendering
        };
      }

      // Ensure timing fits within video duration
      if (custom.timing) {
        return {
          ...custom,
          timing: {
            start: Math.min(custom.timing.start, script.totalDuration),
            end: Math.min(custom.timing.end, script.totalDuration),
          },
        };
      }

      return custom;
    });
  }

  /**
   * Convert customization to renderable asset
   */
  private customizationToAsset(
    customization: VisualCustomization,
    totalDuration: number
  ): VisualAsset | null {
    const timing = customization.timing || { start: 0, end: totalDuration };
    const position = customization.position || 'center';

    switch (customization.type) {
      case 'logo':
        return {
          type: 'image',
          url: customization.content,
          position,
          size: { width: 150, height: 75 },
          timing,
          animation: 'fade_in',
        };

      case 'text_overlay':
        return {
          type: 'text',
          url: customization.content, // Text content stored in url field
          position,
          size: { width: 800, height: 100 },
          timing,
          animation: 'slide_up',
        };

      case 'image':
        return {
          type: 'image',
          url: customization.content,
          position,
          size: { width: 400, height: 300 },
          timing,
          animation: 'zoom_in',
        };

      case 'chart':
        return {
          type: 'chart',
          url: customization.content, // Chart data/config
          position,
          size: { width: 600, height: 400 },
          timing,
          animation: 'draw',
        };

      case 'background':
        // Backgrounds handled separately
        return null;

      default:
        logger.warn(`Unknown customization type: ${customization.type}`);
        return null;
    }
  }

  /**
   * Convert visual cue to asset
   */
  private visualCueToAsset(
    cue: string,
    startTime: number,
    duration: number
  ): VisualAsset | null {
    const cueConfigs: Record<string, Partial<VisualAsset>> = {
      show_chart: {
        type: 'placeholder',
        url: 'chart_placeholder',
        position: 'center-right',
        size: { width: 400, height: 300 },
        animation: 'draw',
      },
      show_team: {
        type: 'placeholder',
        url: 'team_placeholder',
        position: 'center',
        size: { width: 600, height: 400 },
        animation: 'fade_in',
      },
      show_product: {
        type: 'placeholder',
        url: 'product_placeholder',
        position: 'center',
        size: { width: 800, height: 450 },
        animation: 'zoom_in',
      },
      show_testimonial: {
        type: 'text',
        url: 'testimonial_placeholder',
        position: 'center',
        size: { width: 800, height: 200 },
        animation: 'fade_in',
      },
    };

    const config = cueConfigs[cue];
    if (!config) return null;

    return {
      ...config,
      timing: { start: startTime, end: startTime + duration },
    } as VisualAsset;
  }

  /**
   * Generate background configuration
   */
  private generateBackgroundConfig(
    visualConfig: VisualConfig,
    brandConfig: BrandConfig
  ): BackgroundConfig {
    // Check for background customization
    const bgCustom = visualConfig.customizations.find(c => c.type === 'background');

    if (bgCustom) {
      // Industry-specific or custom background
      return {
        type: 'image',
        value: bgCustom.content,
        blur: 5,
      };
    }

    // Use brand gradient
    if (brandConfig.primaryColor && brandConfig.secondaryColor) {
      return {
        type: 'gradient',
        value: `linear-gradient(135deg, ${brandConfig.primaryColor}, ${brandConfig.secondaryColor})`,
      };
    }

    // Default solid color
    return {
      type: 'solid',
      value: visualConfig.backgroundColor || '#f5f5f5',
    };
  }

  /**
   * Generate thumbnail configuration
   */
  generateThumbnailConfig(
    script: GeneratedScript,
    visualConfig: VisualConfig,
    profile: RecipientProfile
  ): {
    timestamp: number;
    overlays: VisualAsset[];
  } {
    // Select timestamp for thumbnail (usually intro)
    const thumbnailTime = 2; // 2 seconds into video

    const overlays: VisualAsset[] = [];

    // Add personalized text overlay
    if (profile.firstName) {
      overlays.push({
        type: 'text',
        url: `Hey ${profile.firstName}!`,
        position: 'center',
        size: { width: 600, height: 80 },
        timing: { start: 0, end: 0 },
        animation: 'none',
      });
    }

    // Add play button overlay
    overlays.push({
      type: 'icon',
      url: 'play_button',
      position: 'center',
      size: { width: 80, height: 80 },
      timing: { start: 0, end: 0 },
      opacity: 0.9,
    });

    return {
      timestamp: thumbnailTime,
      overlays,
    };
  }

  /**
   * Validate visual configuration
   */
  validateVisualConfig(config: VisualConfig): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check resolution
    if (!this.defaultResolutions[config.resolution as keyof typeof this.defaultResolutions]) {
      errors.push(`Invalid resolution: ${config.resolution}`);
    }

    // Check aspect ratio
    const validAspectRatios = ['16:9', '4:3', '1:1', '9:16'];
    if (!validAspectRatios.includes(config.aspectRatio)) {
      warnings.push(`Unusual aspect ratio: ${config.aspectRatio}`);
    }

    // Check customizations
    for (const custom of config.customizations) {
      if (custom.type === 'logo' || custom.type === 'image') {
        if (!custom.content.startsWith('http') && !custom.content.startsWith('/')) {
          errors.push(`Invalid asset URL: ${custom.content}`);
        }
      }

      if (custom.timing) {
        if (custom.timing.start < 0) {
          errors.push('Timing cannot start before 0');
        }
        if (custom.timing.end <= custom.timing.start) {
          errors.push('Timing end must be after start');
        }
      }
    }

    // Check for overlapping text overlays
    const textOverlays = config.customizations.filter(c => c.type === 'text_overlay');
    if (textOverlays.length > 3) {
      warnings.push('Multiple text overlays may clutter the video');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Get resolution dimensions
   */
  getResolutionDimensions(resolution: string): { width: number; height: number } {
    return (
      this.defaultResolutions[resolution as keyof typeof this.defaultResolutions] ||
      this.defaultResolutions['1080p']
    );
  }

  /**
   * Calculate optimal font size for text overlay
   */
  calculateFontSize(
    text: string,
    containerWidth: number,
    maxFontSize: number = 48
  ): number {
    // Approximate characters that fit per line at max font size
    const charsPerLine = Math.floor(containerWidth / (maxFontSize * 0.6));
    const textLength = text.length;

    if (textLength <= charsPerLine) {
      return maxFontSize;
    }

    // Scale down font size for longer text
    const ratio = charsPerLine / textLength;
    return Math.max(16, Math.floor(maxFontSize * Math.sqrt(ratio)));
  }
}

export const visualPersonalizationController = new VisualPersonalizationController();
