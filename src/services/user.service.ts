import { userApi } from '../api/user.api';
import type { CreateUserByAdminRequest, CreateUserWithEmployeeRequest, UpdateUserPasswordRequest } from '../types/user.types';
import type { NotificationSettings } from '../types/user.types';
import type { PaginationParams } from '../types/common.types';

export const userService = {
    getMe: async () => {
        return await userApi.getMe();
    },

    getAll: async (pageData: PaginationParams) => {
        return await userApi.getAll(pageData);
    },

    getOperators: async () => await userApi.getOperators(),

    getById: async (id: string) => {
        return await userApi.getById(id);
    },

    getByEmployeeId: async (employeeId: string) => {
        return await userApi.getByEmployeeId(employeeId);
    },

    createForEmployee: async (employeeId: string, userData: CreateUserByAdminRequest) => {
        return await userApi.createForEmployee(employeeId, userData);
    },

    createWithEmployee: async (userData: CreateUserWithEmployeeRequest) => {
        return await userApi.createWithEmployee(userData);
    },

    update: async (id: string, userData: CreateUserWithEmployeeRequest) => {
        return await userApi.update(id, userData);
    },

    updatePassword: async (request: UpdateUserPasswordRequest) => {
        await userApi.updatePassword(request);
    },

    forceResetPassword: async (id: string) => {
        return await userApi.forceResetPassword(id);
    },

    activate: async (id: string) => {
        await userApi.activate(id);
    },

    revokeAccess: async (id: string) => {
        return await userApi.revokeAccess(id);
    },

    getNotificationSettings: async (): Promise<NotificationSettings> => {
        return await userApi.getNotificationSettings();
    },

    updateNotificationSettings: async (request: NotificationSettings) => {
        await userApi.updateNotificationSettings(request);
    }
};
