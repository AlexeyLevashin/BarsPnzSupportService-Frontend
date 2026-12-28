import React, { useEffect, useRef, useState } from 'react';

export interface DropdownOption<T extends string> {
    value: T;
    label: string;
}

interface MultiSelectDropdownProps<T extends string> {
    label: string;
    options: DropdownOption<T>[];
    value: T[];
    onChange: (value: T[]) => void;
    loading?: boolean;
}

export function MultiSelectDropdown<T extends string>({
    label,
    options,
    value,
    onChange,
    loading
}: MultiSelectDropdownProps<T>) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const toggle = (optionValue: T) => {
        if (value.includes(optionValue)) {
            onChange(value.filter(v => v !== optionValue));
        } else {
            onChange([...value, optionValue]);
        }
    };

    const summary = value.length === 0
        ? (loading ? 'Загрузка...' : 'Все')
        : `Выбрано: ${value.length}`;

    return (
        <div className="multi-select" ref={containerRef}>
            <button
                type="button"
                className="filter-select-btn"
                onClick={() => setIsOpen(prev => !prev)}
            >
                <span className="filter-select-label">{label}:</span>
                <span className="filter-select-summary">{summary}</span>
                <span className="filter-select-arrow">▾</span>
            </button>

            {isOpen && (
                <div className="multi-select-dropdown">
                    {options.length === 0 ? (
                        <div className="multi-select-empty">Нет вариантов</div>
                    ) : options.map(option => (
                        <label key={option.value} className="multi-select-option">
                            <input
                                type="checkbox"
                                checked={value.includes(option.value)}
                                onChange={() => toggle(option.value)}
                            />
                            <span>{option.label}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
