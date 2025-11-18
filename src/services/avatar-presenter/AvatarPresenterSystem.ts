import { logger } from '../../utils/logger';
import { PresenterConfig, GeneratedScript } from '../../types';

interface AvatarProfile {
  id: string;
  name: string;
  type: 'ai' | 'human';
  gender: 'male' | 'female' | 'neutral';
  age: 'young' | 'middle' | 'senior';
  ethnicity?: string;
  style: 'professional' | 'casual' | 'formal';
  voiceId: string;
  thumbnailUrl: string;
  videoUrl?: string;
}

interface VoiceProfile {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'neutral';
  accent: string;
  style: 'professional' | 'casual' | 'warm' | 'authoritative';
  speed: number;
  pitch: number;
  sampleUrl: string;
}

interface PresenterRenderConfig {
  avatarId: string;
  voiceId: string;
  script: string;
  emotions: EmotionTimestamp[];
  gestures: GestureTimestamp[];
  eyeContact: EyeContactConfig;
}

interface EmotionTimestamp {
  timestamp: number;
  emotion: 'neutral' | 'happy' | 'serious' | 'excited' | 'empathetic';
  intensity: number;
}

interface GestureTimestamp {
  timestamp: number;
  gesture: string;
  duration: number;
}

interface EyeContactConfig {
  lookAtCamera: number; // percentage of time
  naturalBreaks: boolean;
}

export class AvatarPresenterSystem {
  // Available AI avatars
  private readonly avatars: AvatarProfile[] = [
    {
      id: 'alex-professional',
      name: 'Alex',
      type: 'ai',
      gender: 'male',
      age: 'middle',
      style: 'professional',
      voiceId: 'voice-alex-pro',
      thumbnailUrl: '/avatars/alex-pro-thumb.jpg',
    },
    {
      id: 'sarah-friendly',
      name: 'Sarah',
      type: 'ai',
      gender: 'female',
      age: 'young',
      style: 'casual',
      voiceId: 'voice-sarah-friendly',
      thumbnailUrl: '/avatars/sarah-friendly-thumb.jpg',
    },
    {
      id: 'james-executive',
      name: 'James',
      type: 'ai',
      gender: 'male',
      age: 'senior',
      style: 'formal',
      voiceId: 'voice-james-exec',
      thumbnailUrl: '/avatars/james-exec-thumb.jpg',
    },
    {
      id: 'maya-warm',
      name: 'Maya',
      type: 'ai',
      gender: 'female',
      age: 'middle',
      style: 'professional',
      voiceId: 'voice-maya-warm',
      thumbnailUrl: '/avatars/maya-warm-thumb.jpg',
    },
    {
      id: 'david-technical',
      name: 'David',
      type: 'ai',
      gender: 'male',
      age: 'young',
      style: 'casual',
      voiceId: 'voice-david-tech',
      thumbnailUrl: '/avatars/david-tech-thumb.jpg',
    },
  ];

  // Available voices
  private readonly voices: VoiceProfile[] = [
    {
      id: 'voice-alex-pro',
      name: 'Alex Professional',
      gender: 'male',
      accent: 'American',
      style: 'professional',
      speed: 1.0,
      pitch: 1.0,
      sampleUrl: '/voices/alex-pro-sample.mp3',
    },
    {
      id: 'voice-sarah-friendly',
      name: 'Sarah Friendly',
      gender: 'female',
      accent: 'American',
      style: 'warm',
      speed: 1.05,
      pitch: 1.1,
      sampleUrl: '/voices/sarah-friendly-sample.mp3',
    },
    {
      id: 'voice-james-exec',
      name: 'James Executive',
      gender: 'male',
      accent: 'British',
      style: 'authoritative',
      speed: 0.95,
      pitch: 0.9,
      sampleUrl: '/voices/james-exec-sample.mp3',
    },
    {
      id: 'voice-maya-warm',
      name: 'Maya Warm',
      gender: 'female',
      accent: 'American',
      style: 'warm',
      speed: 1.0,
      pitch: 1.05,
      sampleUrl: '/voices/maya-warm-sample.mp3',
    },
    {
      id: 'voice-david-tech',
      name: 'David Technical',
      gender: 'male',
      accent: 'American',
      style: 'casual',
      speed: 1.1,
      pitch: 1.0,
      sampleUrl: '/voices/david-tech-sample.mp3',
    },
  ];

  /**
   * Get all available avatars
   */
  getAvailableAvatars(): AvatarProfile[] {
    return this.avatars;
  }

  /**
   * Get all available voices
   */
  getAvailableVoices(): VoiceProfile[] {
    return this.voices;
  }

  /**
   * Select optimal avatar based on context
   */
  selectOptimalAvatar(
    communicationType: string,
    tone: string,
    targetAudience?: string
  ): AvatarProfile {
    // Match avatar style to communication context
    let preferredStyle: 'professional' | 'casual' | 'formal' = 'professional';

    if (communicationType === 'INTERNAL_ANNOUNCEMENT' || tone === 'formal') {
      preferredStyle = 'formal';
    } else if (
      communicationType === 'CUSTOMER_ONBOARDING' ||
      tone === 'friendly' ||
      tone === 'casual'
    ) {
      preferredStyle = 'casual';
    }

    // Find matching avatar
    const matchingAvatars = this.avatars.filter(a => a.style === preferredStyle);

    if (matchingAvatars.length > 0) {
      // Return first matching avatar (could be randomized or based on other criteria)
      return matchingAvatars[0];
    }

    // Default to first professional avatar
    return this.avatars.find(a => a.style === 'professional') || this.avatars[0];
  }

  /**
   * Select optimal voice for avatar
   */
  selectOptimalVoice(
    avatarId: string,
    communicationStyle: string
  ): VoiceProfile {
    const avatar = this.avatars.find(a => a.id === avatarId);

    if (avatar) {
      // First try to use avatar's default voice
      const defaultVoice = this.voices.find(v => v.id === avatar.voiceId);
      if (defaultVoice) {
        return defaultVoice;
      }
    }

    // Match voice style to communication
    let preferredStyle: VoiceProfile['style'] = 'professional';

    if (communicationStyle === 'empathetic' || communicationStyle === 'friendly') {
      preferredStyle = 'warm';
    } else if (communicationStyle === 'authoritative') {
      preferredStyle = 'authoritative';
    } else if (communicationStyle === 'casual') {
      preferredStyle = 'casual';
    }

    const matchingVoice = this.voices.find(v => v.style === preferredStyle);
    return matchingVoice || this.voices[0];
  }

  /**
   * Build presenter render configuration
   */
  buildRenderConfig(
    presenterConfig: PresenterConfig,
    script: GeneratedScript
  ): PresenterRenderConfig {
    const avatarId = presenterConfig.avatarId || this.avatars[0].id;
    const voiceId = presenterConfig.voiceId || this.avatars[0].voiceId;

    // Generate emotion timeline based on script content
    const emotions = this.generateEmotionTimeline(script);

    // Generate gesture timeline
    const gestures = this.generateGestureTimeline(script);

    // Configure eye contact
    const eyeContact = this.configureEyeContact(presenterConfig.type);

    return {
      avatarId,
      voiceId,
      script: script.fullScript,
      emotions,
      gestures,
      eyeContact,
    };
  }

  /**
   * Generate emotion timeline based on script segments
   */
  private generateEmotionTimeline(script: GeneratedScript): EmotionTimestamp[] {
    const emotions: EmotionTimestamp[] = [];
    let currentTime = 0;

    for (const segment of script.segments) {
      let emotion: EmotionTimestamp['emotion'] = 'neutral';
      let intensity = 0.5;

      // Determine emotion based on segment type and content
      switch (segment.type) {
        case 'intro':
          emotion = 'happy';
          intensity = 0.7;
          break;
        case 'social_proof':
          emotion = 'serious';
          intensity = 0.6;
          break;
        case 'cta':
          emotion = 'excited';
          intensity = 0.8;
          break;
        case 'outro':
          emotion = 'happy';
          intensity = 0.6;
          break;
        default:
          // Analyze content for emotion cues
          const content = segment.content.toLowerCase();
          if (content.includes('challenge') || content.includes('problem')) {
            emotion = 'empathetic';
            intensity = 0.6;
          } else if (content.includes('excited') || content.includes('great')) {
            emotion = 'excited';
            intensity = 0.7;
          }
      }

      emotions.push({
        timestamp: currentTime,
        emotion,
        intensity,
      });

      currentTime += segment.duration;
    }

    return emotions;
  }

  /**
   * Generate gesture timeline
   */
  private generateGestureTimeline(script: GeneratedScript): GestureTimestamp[] {
    const gestures: GestureTimestamp[] = [];
    let currentTime = 0;

    for (const segment of script.segments) {
      // Add gestures based on segment type
      switch (segment.type) {
        case 'intro':
          gestures.push({
            timestamp: currentTime,
            gesture: 'wave',
            duration: 1,
          });
          break;
        case 'body':
          // Add explanatory gestures
          if (segment.content.includes('first') || segment.content.includes('1)')) {
            gestures.push({
              timestamp: currentTime + 1,
              gesture: 'count_one',
              duration: 0.5,
            });
          }
          break;
        case 'cta':
          gestures.push({
            timestamp: currentTime + segment.duration - 2,
            gesture: 'point_forward',
            duration: 1,
          });
          break;
        case 'outro':
          gestures.push({
            timestamp: currentTime + segment.duration - 1,
            gesture: 'thumbs_up',
            duration: 1,
          });
          break;
      }

      currentTime += segment.duration;
    }

    return gestures;
  }

  /**
   * Configure eye contact behavior
   */
  private configureEyeContact(presenterType: string): EyeContactConfig {
    // AI avatars maintain more eye contact
    if (presenterType === 'AI_AVATAR') {
      return {
        lookAtCamera: 85,
        naturalBreaks: true,
      };
    }

    // Real person or animated - more natural eye movement
    return {
      lookAtCamera: 70,
      naturalBreaks: true,
    };
  }

  /**
   * Generate audio from script using text-to-speech
   */
  async generateAudio(
    script: string,
    voiceId: string,
    options?: {
      speed?: number;
      pitch?: number;
      pausesBetweenSentences?: number;
    }
  ): Promise<{
    audioUrl: string;
    duration: number;
    wordTimings: Array<{ word: string; start: number; end: number }>;
  }> {
    const voice = this.voices.find(v => v.id === voiceId);
    const speed = options?.speed || voice?.speed || 1.0;
    const pitch = options?.pitch || voice?.pitch || 1.0;

    // In production, this would call a TTS service like:
    // - ElevenLabs
    // - Amazon Polly
    // - Google Cloud Text-to-Speech
    // - Azure Speech Services

    logger.info(`Generating audio with voice ${voiceId}`, { speed, pitch });

    // Placeholder response
    const estimatedDuration = this.estimateAudioDuration(script, speed);

    return {
      audioUrl: `/generated-audio/${Date.now()}.mp3`,
      duration: estimatedDuration,
      wordTimings: this.generateWordTimings(script, estimatedDuration),
    };
  }

  /**
   * Estimate audio duration
   */
  private estimateAudioDuration(script: string, speed: number): number {
    const words = script.split(/\s+/).length;
    const baseWPM = 150;
    const adjustedWPM = baseWPM * speed;

    return Math.round((words / adjustedWPM) * 60);
  }

  /**
   * Generate word timings for lip sync
   */
  private generateWordTimings(
    script: string,
    duration: number
  ): Array<{ word: string; start: number; end: number }> {
    const words = script.split(/\s+/);
    const timings: Array<{ word: string; start: number; end: number }> = [];

    const avgWordDuration = duration / words.length;
    let currentTime = 0;

    for (const word of words) {
      const wordDuration = avgWordDuration * (word.length / 5); // Adjust by word length
      timings.push({
        word,
        start: currentTime,
        end: currentTime + wordDuration,
      });
      currentTime += wordDuration;
    }

    return timings;
  }

  /**
   * Validate presenter configuration
   */
  validatePresenterConfig(config: PresenterConfig): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check presenter type
    const validTypes = ['AI_AVATAR', 'REAL_PERSON', 'VOICE_ONLY', 'ANIMATED'];
    if (!validTypes.includes(config.type)) {
      errors.push(`Invalid presenter type: ${config.type}`);
    }

    // Check avatar ID if specified
    if (config.avatarId) {
      const avatarExists = this.avatars.some(a => a.id === config.avatarId);
      if (!avatarExists) {
        errors.push(`Avatar not found: ${config.avatarId}`);
      }
    }

    // Check voice ID if specified
    if (config.voiceId) {
      const voiceExists = this.voices.some(v => v.id === config.voiceId);
      if (!voiceExists) {
        errors.push(`Voice not found: ${config.voiceId}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get avatar by ID
   */
  getAvatar(avatarId: string): AvatarProfile | undefined {
    return this.avatars.find(a => a.id === avatarId);
  }

  /**
   * Get voice by ID
   */
  getVoice(voiceId: string): VoiceProfile | undefined {
    return this.voices.find(v => v.id === voiceId);
  }
}

export const avatarPresenterSystem = new AvatarPresenterSystem();
