export interface PaginationParams {
    page: number;
    pageSize: number;
}

export interface PagedFilterParams extends PaginationParams {
    search?: string | undefined;
    sortBy?: string | undefined;
    descending?: boolean | undefined;
}

export interface PageInfo {
    pageNumber: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
}

export interface PagedResponse<T> {
    items: T[];
    pageInfo: PageInfo;
}