/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Cattle {
  id?: number;
  name: string;
  tagId: string;
  breed: string;
  birthDate: string;
  photoUrl?: string;
  status: 'active' | 'sold' | 'dry';
}

export interface MilkLog {
  id?: number;
  cattleId: number;
  date: string; // YYYY-MM-DD
  morningYield: number;
  eveningYield: number;
}

export interface Vaccination {
  id?: number;
  cattleId: number;
  name: string; // FMD, etc.
  scheduledDate: string;
  completedDate?: string;
  notes?: string;
}
