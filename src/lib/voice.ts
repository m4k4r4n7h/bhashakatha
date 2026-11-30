import { Capacitor } from '@capacitor/core';
import type { LanguageTag } from '../types';

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  0: RecognitionAlternative;
  length: number;
}

interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResult };
}

interface RecognitionErrorEvent {
  error: string;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type RecognitionConstructor = new () => RecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

function webRecognition(): RecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const scope = window as SpeechWindow;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

function localeFor(language: LanguageTag): string {
  if (language === 'kn') {
    return 'kn-IN';
  }
  if (language === 'en') {
    return 'en-IN';
  }
  return 'hi-IN';
}

export function voiceAvailable(): boolean {
  return Capacitor.isNativePlatform() || webRecognition() !== null;
}

function webListen(language: LanguageTag): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const Constructor = webRecognition();
    if (!Constructor) {
      reject(new Error('This browser does not expose speech recognition. Use Chrome or paste the transcript.'));
      return;
    }
    const recognition = new Constructor();
    const transcripts: string[] = [];
    let finished = false;
    recognition.lang = localeFor(language);
    recognition.continuous = false;
    recognition.interimResults = false;
    const timer = window.setTimeout(() => {
      if (!finished) {
        recognition.stop();
      }
    }, 25000);
    const settle = () => {
      if (finished) {
        return;
      }
      finished = true;
      window.clearTimeout(timer);
      resolve(transcripts.join(' ').trim());
    };
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index][0]?.transcript ?? '';
        if (transcript) {
          transcripts.push(transcript);
        }
      }
    };
    recognition.onerror = (event) => {
      if (finished) {
        return;
      }
      finished = true;
      window.clearTimeout(timer);
      reject(new Error(`Speech recognition stopped: ${event.error}`));
    };
    recognition.onend = settle;
    try {
      recognition.start();
    } catch (error) {
      finished = true;
      window.clearTimeout(timer);
      reject(error instanceof Error ? error : new Error('Could not start speech recognition.'));
    }
  });
}

async function nativeListen(language: LanguageTag): Promise<string> {
  const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
  const permission = await SpeechRecognition.checkPermissions();
  if (permission.speechRecognition !== 'granted') {
    await SpeechRecognition.requestPermissions();
  }
  const result = await SpeechRecognition.start({
    language: localeFor(language),
    prompt: 'Speak the land-memory account now',
    partialResults: false,
    maxResults: 1
  });
  return (result.matches ?? [])[0] ?? '';
}

export async function captureVoice(language: LanguageTag): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    return nativeListen(language);
  }
  return webListen(language);
}
