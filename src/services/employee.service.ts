import { employeeApi } from '../api/employee.api';
import type { CreateEmployeeRequest, EmployeeFilterParams } from '../types/employee.types';

export const employeeService = {
    getAll: async (filter: EmployeeFilterParams) => {
        return await employeeApi.getAll(filter);
    },

    create: async (data: CreateEmployeeRequest) => {
        return await employeeApi.create(data);
    },

    update: async (id: string, data: CreateEmployeeRequest) => {
        return await employeeApi.update(id, data);
    },

    delete: async (id: string) => {
        return await employeeApi.delete(id);
    }
};
