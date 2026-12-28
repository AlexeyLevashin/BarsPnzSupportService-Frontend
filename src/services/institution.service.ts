import { institutionApi } from '../api/institution.api';
import type { CreateInstitutionRequest, InstitutionFilterParams } from '../types/institution.types';

export const institutionService = {
    getAll: async (filter: InstitutionFilterParams) => {
        return await institutionApi.getAll(filter);
    },

    getById: async (id: string) => {
        return await institutionApi.getById(id);
    },

    getMy: async () => {
        return await institutionApi.getMy();
    },

    create: async (data: CreateInstitutionRequest) => {
        return await institutionApi.create(data);
    },

    update: async (id: string, data: CreateInstitutionRequest) => {
        return await institutionApi.update(id, data);
    },

    delete: async (id: string) => {
        return await institutionApi.delete(id);
    }
};