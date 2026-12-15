import apiClient from './apiClient';
import { unwrap } from './createCrudService';

const settingsService = {
  async get() {
    return unwrap(await apiClient.get('/settings'));
  },
  async update(changes) {
    return unwrap(await apiClient.patch('/settings', changes));
  },
};

export default settingsService;
