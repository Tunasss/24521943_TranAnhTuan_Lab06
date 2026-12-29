import type { Post, StoryItem } from '../types/post';

/**
 * Clearly marked illustrative community dossier fixtures for Lab 06 Homework 1.
 * No real-world accusations or legal claims are asserted.
 */
export const ILLUSTRATIVE_STORIES: readonly StoryItem[] = [
  {
    id: 'story-01',
    code: 'LOG-01',
    subject: 'Himass Dossier',
    title: '60fps POV Handcam Frame Check',
    timestampLabel: '12m ago',
    summary: 'Illustrative fixture comparing handcam mouse motion against replay ticks.',
    badge: 'Illustrative',
  },
  {
    id: 'story-02',
    code: 'LOG-02',
    subject: 'TanVuu Dossier',
    title: 'Recoil Vector Distribution',
    timestampLabel: '28m ago',
    summary: 'Illustrative fixture showing vertical recoil consistency across 3 rounds.',
    badge: 'Illustrative',
  },
  {
    id: 'story-03',
    code: 'LOG-03',
    subject: 'Server Tick Audit',
    title: 'Packet Loss & Jitter Capture',
    timestampLabel: '45m ago',
    summary: 'Illustrative network latency log recorded during round 7 replay.',
    badge: 'Telemetry',
  },
  {
    id: 'story-04',
    code: 'LOG-04',
    subject: 'Moderator Review',
    title: 'Signed Media Chain-of-Custody',
    timestampLabel: '1h ago',
    summary: 'Illustrative note confirming direct cloud upload SHA-256 verification.',
    badge: 'Verified',
  },
];

export const FALLBACK_ILLUSTRATIVE_POSTS: readonly Post[] = [
  {
    _id: 'fixture-post-01',
    authorUid: 'fixture-uid-01',
    username: 'S3T_TelemetryLab',
    caption:
      'Illustrative Fixture #1: Sample 60fps recoil vector timeline for the #JusticeForHimassTanVuu community dossier.',
    mediaUrl: 'http://localhost:5173/assets/evidence-telemetry.svg',
    clientRequestId: '10000000-0000-4000-8000-000000000001',
    createdAt: '2026-12-29T12:30:00.000Z',
  },
  {
    _id: 'fixture-post-02',
    authorUid: 'fixture-uid-02',
    username: 'CommunityVerifier',
    caption:
      'Illustrative Fixture #2: Synchronized handcam frame buffer checkpoint verified via signed direct cloud upload.',
    mediaUrl: 'http://localhost:5173/assets/evidence-handcam.svg',
    clientRequestId: '10000000-0000-4000-8000-000000000002',
    createdAt: '2026-12-29T11:45:00.000Z',
  },
];
