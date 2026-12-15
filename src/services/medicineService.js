import createCrudService from './createCrudService';

const base = createCrudService('/medicines');

const medicineService = {
  ...base,
  async search(query) {
    return base.list({ q: query.trim() });
  },
};

export default medicineService;
