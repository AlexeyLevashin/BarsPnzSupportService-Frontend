import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { institutionService } from '../services/institution.service';
import { employeeService } from '../services/employee.service';
import { jobTitleService } from '../services/jobTitle.service';
import type { InstitutionResponse, CreateInstitutionRequest, InstitutionFilterParams } from '../types/institution.types';
import type { GetEmployeeResponse } from '../types/employee.types';
import type { GetJobTitleResponse } from '../types/jobTitle.types';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../lib/errorHandler';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { parsePage, updateSearchParams } from '../lib/filterParams';
import '../css/institution.css';
import '../css/filters.css';

import { PageHeader } from '../components/ui/PageHeader';
import { TableToolbar } from '../components/ui/TableToolbar';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';

const institutionSortOptions = [
    { value: 'name', label: 'По наименованию' },
    { value: 'inn', label: 'По ИНН' },
    { value: 'createdAt', label: 'По дате добавления' },
];

const emptyForm: CreateInstitutionRequest = {
    name: '',
    inn: '',
    phoneNumber: null,
    email: null,
    headId: null
};

const emptyHeadForm = {
    name: '',
    surname: '',
    patronymic: '' as string | null,
    phoneNumber: '' as string | null,
    email: '' as string | null
};

const formatEmployeeFio = (emp: { surname: string | null; name: string | null; patronymic?: string | null }) =>
    [emp.surname, emp.name, emp.patronymic].filter(Boolean).join(' ') || 'Не указано';

export const InstitutionsPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const page = parsePage(searchParams.get('page'));
    const pageSize = parsePage(searchParams.get('pageSize'), 10);

    const urlSearch = searchParams.get('search') ?? '';
    const [searchInput, setSearchInput] = useState(urlSearch);
    const debouncedSearch = useDebouncedValue(searchInput, 300);
    const sortBy = searchParams.get('sortBy') ?? 'name';
    const descending = searchParams.get('descending') !== 'false';
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);

    const [institutions, setInstitutions] = useState<InstitutionResponse[]>([]);
    const [employees, setEmployees] = useState<GetEmployeeResponse[]>([]);
    const [jobTitles, setJobTitles] = useState<GetJobTitleResponse[]>([]);
    const [jobTitlesLoading, setJobTitlesLoading] = useState(true);
    const [newJobTitleName, setNewJobTitleName] = useState('');
    const [isCreatingJobTitle, setIsCreatingJobTitle] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [totalPages, setTotalPages] = useState(1);
    const [hasPrev, setHasPrev] = useState(false);
    const [hasNext, setHasNext] = useState(false);

    const [modalMode, setModalMode] = useState<'none' | 'details' | 'form' | 'create-head' | 'delete'>('none');
    const [selectedInst, setSelectedInst] = useState<InstitutionResponse | null>(null);
    const [formData, setFormData] = useState<CreateInstitutionRequest>({ ...emptyForm });
    const [headForm, setHeadForm] = useState({ ...emptyHeadForm });
    const [isSaving, setIsSaving] = useState(false);

    const applyFilterPatch = useCallback((patch: Record<string, string | string[] | null | undefined>) => {
        setSearchParams(previous => updateSearchParams(previous, patch));
    }, [setSearchParams]);

    useEffect(() => {
        // Пропускаем синхронизацию для собственного обновления URL из debounce,
        // чтобы не затирать символы, набранные пользователем во время запроса.
        if (urlSearch === debouncedSearch.trim()) return;
        setSearchInput(urlSearch);
    }, [urlSearch, debouncedSearch]);

    useEffect(() => {
        const normalized = debouncedSearch.trim();
        if (normalized === urlSearch) return;
        applyFilterPatch({ search: normalized || null });
    }, [debouncedSearch, urlSearch, applyFilterPatch]);

    const institutionFilter = useMemo<InstitutionFilterParams>(() => ({
        page,
        pageSize,
        search: urlSearch || undefined,
        sortBy,
        descending,
    }), [page, pageSize, urlSearch, sortBy, descending]);

    const fetchInstitutions = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await institutionService.getAll(institutionFilter);
            setInstitutions(res.items);
            setTotalPages(res.pageInfo.totalPages);
            setHasPrev(res.pageInfo.hasPreviousPage);
            setHasNext(res.pageInfo.hasNextPage);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Ошибка при загрузке учреждений'));
        } finally {
            setIsLoading(false);
        }
    }, [institutionFilter]);

    const fetchEmployees = async () => {
        try {
            const loaded: GetEmployeeResponse[] = [];
            let pageNumber = 1;
            let hasNextPage = true;
            while (hasNextPage) {
                const res = await employeeService.getAll({ page: pageNumber, pageSize: 50 });
                loaded.push(...res.items);
                hasNextPage = res.pageInfo.hasNextPage;
                pageNumber++;
            }
            setEmployees(loaded);
        } catch (error) {
            console.error(getErrorMessage(error, 'Ошибка загрузки сотрудников'));
        }
    };

    useEffect(() => {
        void fetchInstitutions();
    }, [fetchInstitutions]);

    useEffect(() => {
        fetchEmployees();
        jobTitleService.getAll()
            .then(titles => setJobTitles(titles.sort((a, b) => a.name.localeCompare(b.name))))
            .catch(error => toast.error(getErrorMessage(error, 'Ошибка при загрузке должностей')))
            .finally(() => setJobTitlesLoading(false));
    }, []);

    const handleCreateJobTitle = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = newJobTitleName.trim();
        if (!name) return;

        setIsCreatingJobTitle(true);
        try {
            const created = await jobTitleService.create({ name });
            setJobTitles(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
            setNewJobTitleName('');
            toast.success(`Должность «${created.name}» добавлена`);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Ошибка при создании должности'));
        } finally {
            setIsCreatingJobTitle(false);
        }
    };

    const handleRowClick = (inst: InstitutionResponse) => {
        setSelectedInst(inst);
        setModalMode('details');
    };

    const handleCreateClick = () => {
        setSelectedInst(null);
        setFormData({ ...emptyForm });
        setModalMode('form');
    };

    const handleEditClick = () => {
        if (selectedInst) {
            setFormData({
                name: selectedInst.name,
                inn: selectedInst.inn,
                phoneNumber: selectedInst.phoneNumber ?? null,
                email: selectedInst.email ?? null,
                headId: selectedInst.headId ?? null
            });
            setModalMode('form');
        }
    };

    const openCreateHead = () => {
        setHeadForm({ ...emptyHeadForm });
        setModalMode('create-head');
    };

    const handleCreateHead = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Сотрудника создаём без учреждений — привяжем после создания учреждения
            const employeeId = await employeeService.create({
                name: headForm.name,
                surname: headForm.surname,
                patronymic: headForm.patronymic || null,
                phoneNumber: headForm.phoneNumber || null,
                email: headForm.email || null,
                workplaces: []
            });

            const newEmployee: GetEmployeeResponse = {
                id: employeeId,
                name: headForm.name,
                surname: headForm.surname,
                patronymic: headForm.patronymic || null,
                phoneNumber: headForm.phoneNumber || null,
                email: headForm.email || null,
                isUser: false,
                workplaces: []
            };

            setEmployees(prev => [newEmployee, ...prev]);
            setFormData(prev => ({ ...prev, headId: employeeId }));
            toast.success('Руководитель создан. Завершите создание учреждения.');
            setModalMode('form');
        } catch (error) {
            toast.error(getErrorMessage(error, 'Ошибка при создании руководителя'));
        } finally {
            setIsSaving(false);
        }
    };

    const linkHeadToInstitution = async (employeeId: string, institutionId: string) => {
        const employee = employees.find(e => e.id === employeeId);
        const alreadyLinked = employee?.workplaces.some(w => w.institutionId === institutionId);

        if (alreadyLinked) return;

        const workplaces = [
            ...(employee?.workplaces.map(w => ({
                institutionId: w.institutionId,
                jobTitleId: w.jobTitleId ?? null
            })) || []),
            { institutionId, jobTitleId: null }
        ];

        await employeeService.update(employeeId, {
            name: employee?.name || headForm.name,
            surname: employee?.surname || headForm.surname,
            patronymic: employee?.patronymic ?? headForm.patronymic ?? null,
            phoneNumber: employee?.phoneNumber ?? headForm.phoneNumber ?? null,
            email: employee?.email ?? headForm.email ?? null,
            workplaces
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const payload: CreateInstitutionRequest = {
                name: formData.name,
                inn: formData.inn,
                phoneNumber: formData.phoneNumber || null,
                email: formData.email || null,
                headId: formData.headId || null
            };

            if (selectedInst) {
                await institutionService.update(selectedInst.id, payload);

                // При редактировании тоже привяжем главу к учреждению, если ещё не привязан
                if (payload.headId) {
                    try {
                        await linkHeadToInstitution(payload.headId, selectedInst.id);
                    } catch (linkError) {
                        console.error(getErrorMessage(linkError, 'Не удалось привязать руководителя к учреждению'));
                    }
                }

                toast.success('Учреждение успешно обновлено!');
            } else {
                const created = await institutionService.create(payload);

                // После создания учреждения привязываем руководителя (EmployeeInstitutions)
                if (payload.headId && created.id) {
                    try {
                        await linkHeadToInstitution(payload.headId, created.id);
                    } catch (linkError) {
                        console.error(getErrorMessage(linkError, 'Не удалось привязать руководителя к учреждению'));
                        toast.error('Учреждение создано, но не удалось привязать руководителя к списку сотрудников. Привяжите вручную.');
                        setModalMode('none');
                        fetchInstitutions();
                        fetchEmployees();
                        return;
                    }
                }

                toast.success('Учреждение успешно добавлено!');
            }
            setModalMode('none');
            fetchInstitutions();
            fetchEmployees();
        } catch (error: any) {
            if (error?.response?.status === 403) {
                toast.error('У вас нет прав для выполнения этого действия');
            } else {
                toast.error(getErrorMessage(error, 'Произошла ошибка при сохранении'));
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteClick = () => {
        setModalMode('delete');
    };

    const confirmDelete = async () => {
        if (!selectedInst) return;

        try {
            await institutionService.delete(selectedInst.id);
            toast.success('Учреждение успешно удалено');
            setModalMode('none');
            fetchInstitutions();
        } catch (error) {
            toast.error(getErrorMessage(error, 'Ошибка при удалении учреждения'));
        }
    };

    const handlePageChange = (newPage: number) => {
        setSearchParams(previous => updateSearchParams(previous, { page: newPage.toString() }, false));
    };

    const activeFilterCount =
        (urlSearch ? 1 : 0) +
        (sortBy !== 'name' ? 1 : 0) +
        (searchParams.get('descending') === 'false' ? 1 : 0);

    const clearFilters = () => {
        setSearchInput('');
        applyFilterPatch({
            search: null,
            sortBy: null,
            descending: null,
        });
    };

    const formatHead = (inst: InstitutionResponse) => {
        const fio = `${inst.headSurname || ''} ${inst.headName || ''} ${inst.headPatronymic || ''}`.trim();
        return fio || '-';
    };

    const columns: ColumnDef<InstitutionResponse>[] = [
        { header: 'Наименование', key: 'name' },
        { header: 'ИНН', key: 'inn' },
        {
            header: 'Руководитель',
            renderCell: (inst) => formatHead(inst)
        },
        {
            header: 'Телефон',
            renderCell: (inst) => inst.phoneNumber || <span className="text-muted">-</span>
        }
    ];

    return (
        <div className="content-body">
            <PageHeader
                title="Учреждения"
                actionLabel="Добавить учреждение"
                onAction={handleCreateClick}
            />

            <div className="data-card">
                <TableToolbar
                    searchPlaceholder="Поиск учреждений..."
                    searchValue={searchInput}
                    onSearch={setSearchInput}
                    filters={
                        <button
                            type="button"
                            className={`filter-btn ${isFiltersOpen ? 'active' : ''}`}
                            onClick={() => setIsFiltersOpen(prev => !prev)}
                        >
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                            </svg>
                            Фильтры
                            {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
                        </button>
                    }
                />

                {isFiltersOpen && (
                    <div className="filters-panel">
                        <div className="filter-field">
                            <label>Сортировка</label>
                            <select
                                className="filter-select"
                                value={institutionSortOptions.some(option => option.value === sortBy) ? sortBy : 'name'}
                                onChange={event => applyFilterPatch({ sortBy: event.target.value === 'name' ? null : event.target.value })}
                            >
                                {institutionSortOptions.map(option => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label>Направление</label>
                            <select
                                className="filter-select"
                                value={descending ? 'desc' : 'asc'}
                                onChange={event => applyFilterPatch({ descending: event.target.value === 'desc' ? null : 'false' })}
                            >
                                <option value="desc">По убыванию</option>
                                <option value="asc">По возрастанию</option>
                            </select>
                        </div>

                        <div className="filter-actions">
                            <button type="button" className="action-btn-secondary" onClick={clearFilters}>
                                Сбросить фильтры
                            </button>
                        </div>
                    </div>
                )}

                <DataTable<InstitutionResponse>
                    columns={columns}
                    data={institutions}
                    isLoading={isLoading}
                    onRowClick={handleRowClick}
                />

                <div className="pagination">
                    <button className="action-btn-secondary" disabled={!hasPrev}
                            onClick={() => handlePageChange(page - 1)}>
                        Назад
                    </button>
                    <span className="pagination-info">
                        Страница {page} из {totalPages === 0 ? 1 : totalPages}
                    </span>
                    <button className="action-btn-secondary" disabled={!hasNext}
                            onClick={() => handlePageChange(page + 1)}>
                        Вперед
                    </button>
                </div>
            </div>

            <section className="data-card job-titles-card">
                <div className="job-titles-header">
                    <h3>Должности</h3>
                    <form className="job-title-form" onSubmit={handleCreateJobTitle}>
                        <input
                            aria-label="Название новой должности"
                            placeholder="Название должности"
                            value={newJobTitleName}
                            onChange={e => setNewJobTitleName(e.target.value)}
                            required
                        />
                        <button className="action-btn-primary" type="submit" disabled={!newJobTitleName.trim() || isCreatingJobTitle}>
                            {isCreatingJobTitle ? 'Создание...' : 'Добавить'}
                        </button>
                    </form>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead><tr><th className="job-title-number">№</th><th>Название должности</th></tr></thead>
                        <tbody>
                            {jobTitlesLoading ? (
                                <tr><td colSpan={2} className="job-title-empty">Загрузка...</td></tr>
                            ) : jobTitles.length === 0 ? (
                                <tr><td colSpan={2} className="job-title-empty">Должностей пока нет</td></tr>
                            ) : jobTitles.map((title, index) => (
                                <tr key={title.id}><td className="job-title-number">{index + 1}</td><td>{title.name}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {modalMode !== 'none' && (
                <>
                    <div className="modal-backdrop" onClick={() => setModalMode('none')}/>
                    <div className="modal-panel">
                        <button className="close-btn" onClick={() => setModalMode('none')}>✕</button>

                        {modalMode === 'details' && selectedInst && (
                            <div className="modal-details">
                                <h3>{selectedInst.name}</h3>
                                <p><strong>ИНН:</strong> {selectedInst.inn}</p>
                                <p><strong>Телефон:</strong> {selectedInst.phoneNumber || '-'}</p>
                                <p><strong>Email:</strong> {selectedInst.email || '-'}</p>
                                <p><strong>Руководитель:</strong> {formatHead(selectedInst)}</p>

                                <div className="modal-actions">
                                    <button className="action-btn-secondary" onClick={handleEditClick}>Редактировать</button>
                                    <button className="action-btn-danger" onClick={handleDeleteClick}>Удалить</button>
                                </div>
                            </div>
                        )}
                        {modalMode === 'delete' && selectedInst && (
                            <div className="modal-details">
                                <h3 className="modal-header-danger">Удаление учреждения</h3>
                                <p>Вы действительно хотите удалить <strong>{selectedInst.name}</strong>?</p>
                                <p className="modal-warning-text">Это действие необратимо.</p>

                                <div className="modal-actions">
                                    <button className="action-btn-danger" onClick={confirmDelete}>
                                        Да, удалить
                                    </button>
                                    <button className="action-btn-secondary" onClick={() => setModalMode('details')}>
                                        Отмена
                                    </button>
                                </div>
                            </div>
                        )}

                        {modalMode === 'form' && (
                            <form onSubmit={handleSave} className="modal-form">
                                <h3>{selectedInst ? 'Редактирование' : 'Новое учреждение'}</h3>

                                <div className="form-group">
                                    <label>Наименование *</label>
                                    <input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>ИНН *</label>
                                    <input required pattern="\d{10}|\d{12}" title="10 или 12 цифр" value={formData.inn} onChange={e => setFormData({ ...formData, inn: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Телефон</label>
                                    <input type="tel" value={formData.phoneNumber || ''} onChange={e => setFormData({ ...formData, phoneNumber: e.target.value || null })} />
                                </div>
                                <div className="form-group">
                                    <label>Email</label>
                                    <input type="email" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value || null })} />
                                </div>

                                <div className="form-group">
                                    <label>Руководитель</label>
                                    <select
                                        className="form-select"
                                        value={formData.headId || ''}
                                        onChange={e => setFormData({ ...formData, headId: e.target.value || null })}
                                    >
                                        <option value="">-- Без руководителя --</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>
                                                {formatEmployeeFio(emp)}
                                                {emp.email ? ` (${emp.email})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        className="action-btn-secondary"
                                        onClick={openCreateHead}
                                        style={{ marginTop: '8px', width: 'fit-content' }}
                                    >
                                        + Создать нового руководителя
                                    </button>
                                </div>

                                <button type="submit" className="action-btn-primary modal-submit-btn" disabled={isSaving}>
                                    {isSaving ? 'Сохранение...' : 'Сохранить'}
                                </button>
                            </form>
                        )}

                        {modalMode === 'create-head' && (
                            <form onSubmit={handleCreateHead} className="modal-form">
                                <h3>Новый руководитель</h3>
                                <p style={{ marginBottom: '16px', color: 'var(--text-muted)', fontSize: '14px' }}>
                                    Сотрудник будет создан сейчас, а после сохранения учреждения автоматически привяжется к нему.
                                </p>

                                <div className="form-group">
                                    <label>Фамилия *</label>
                                    <input required value={headForm.surname} onChange={e => setHeadForm({ ...headForm, surname: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Имя *</label>
                                    <input required value={headForm.name} onChange={e => setHeadForm({ ...headForm, name: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Отчество</label>
                                    <input value={headForm.patronymic || ''} onChange={e => setHeadForm({ ...headForm, patronymic: e.target.value || null })} />
                                </div>
                                <div className="form-group">
                                    <label>Телефон</label>
                                    <input type="tel" value={headForm.phoneNumber || ''} onChange={e => setHeadForm({ ...headForm, phoneNumber: e.target.value || null })} />
                                </div>
                                <div className="form-group">
                                    <label>Email</label>
                                    <input type="email" value={headForm.email || ''} onChange={e => setHeadForm({ ...headForm, email: e.target.value || null })} />
                                </div>

                                <div className="modal-actions" style={{ marginTop: '8px' }}>
                                    <button type="submit" className="action-btn-primary" disabled={isSaving}>
                                        {isSaving ? 'Создание...' : 'Создать и вернуться'}
                                    </button>
                                    <button type="button" className="action-btn-secondary" onClick={() => setModalMode('form')}>
                                        Назад
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
