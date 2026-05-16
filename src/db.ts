/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Dexie, { type Table } from 'dexie';
import { type Cattle, type MilkLog, type Vaccination } from './types';

export class GokulaDatabase extends Dexie {
  cattle!: Table<Cattle>;
  milkLogs!: Table<MilkLog>;
  vaccinations!: Table<Vaccination>;

  constructor() {
    super('GokulaHealthDB');
    this.version(1).stores({
      cattle: '++id, tagId, name, status',
      milkLogs: '++id, cattleId, date',
      vaccinations: '++id, cattleId, scheduledDate'
    });
  }
}

export const db = new GokulaDatabase();
