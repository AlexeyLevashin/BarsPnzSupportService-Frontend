import type { PagedFilterParams } from './common.types';
import type { UserInstitutionResponse, UserRole } from './user.types';

export interface EmployeeFilterParams extends PagedFilterParams {
    institutionIds?: string[] | undefined;
    jobTitleId?: string | undefined;
    isUser?: boolean | undefined;
    role?: UserRole | undefined;
}

export interface CreateEmployeeRequest {
    name: string;
    surname: string;
    patronymic?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    workplaces: { institutionId: string; jobTitleId?: string | null }[];
}

export interface GetEmployeeResponse {
    id: string;
    name: string | null;
    surname: string | null;
    patronymic?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    isUser: boolean;
    userId?: string | null;
    workplaces: UserInstitutionResponse[];
}
