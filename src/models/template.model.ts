/**
 * Template Models
 * Defines structures for Canva templates
 */

import { StyleFingerprint } from './fingerprint.model';

export interface TemplateInput {
  name?: string;
  canvaJson: Record<string, any>;
  previewUrl?: string;
}

export interface TemplateData {
  id: string;
  name?: string;
  canvaJson: Record<string, any>;
  previewUrl?: string;
  fingerprint?: StyleFingerprint;
  status: TemplateStatus;
  createdAt: Date;
  updatedAt: Date;
}

export enum TemplateStatus {
  PENDING = 'pending',
  ANALYZING = 'analyzing',
  ANALYZED = 'analyzed',
  FAILED = 'failed'
}

export interface TemplateImportRequest {
  canvaTemplateId?: string;
  canvaJson?: Record<string, any>;
  previewImage?: string; // base64 or URL
  autoAnalyze?: boolean;
}

export interface TemplateImportResponse {
  templateId: string;
  status: TemplateStatus;
  message: string;
}

export interface TemplateAnalysisRequest {
  templateId: string;
  forceReanalysis?: boolean;
}

export interface TemplateAnalysisResponse {
  templateId: string;
  fingerprint: StyleFingerprint;
  status: string;
  analyzedAt: Date;
}

