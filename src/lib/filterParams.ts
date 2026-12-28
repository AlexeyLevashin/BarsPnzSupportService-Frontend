export type QueryParamValue = string | string[] | null | undefined;

export function updateSearchParams(
    previous: URLSearchParams,
    patch: Record<string, QueryParamValue>,
    resetPage = true
): URLSearchParams {
    const next = new URLSearchParams(previous);

    for (const [key, value] of Object.entries(patch)) {
        next.delete(key);
        if (Array.isArray(value)) {
            value.filter(v => v !== '').forEach(v => next.append(key, v));
        } else if (value !== null && value !== undefined && value !== '') {
            next.set(key, value);
        }
    }

    if (resetPage && !('page' in patch)) {
        next.set('page', '1');
    }

    return next;
}

export function parsePage(value: string | null, fallback = 1): number {
    const parsed = Number.parseInt(value || '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseBool(value: string | null): boolean | undefined {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
}

/**
 * YYYY-MM-DD (date input) -> начало дня в UTC.
 */
export function dateInputToUtcStart(value: string): string | undefined {
    if (!value) return undefined;
    return `${value}T00:00:00.000Z`;
}

/**
 * YYYY-MM-DD -> начало следующего дня в UTC (эксклюзивная верхняя граница для CreatedTo).
 */
export function dateInputToUtcNextDayStart(value: string): string | undefined {
    if (!value) return undefined;
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return undefined;
    return new Date(Date.UTC(year, month - 1, day + 1)).toISOString();
}
