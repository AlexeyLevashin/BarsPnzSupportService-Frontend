import React from 'react';

export interface ChipOption<T extends string> {
    value: T;
    label: string;
}

interface MultiSelectChipsProps<T extends string> {
    options: ChipOption<T>[];
    value: T[];
    onChange: (value: T[]) => void;
}

export function MultiSelectChips<T extends string>({ options, value, onChange }: MultiSelectChipsProps<T>) {
    const toggle = (optionValue: T) => {
        if (value.includes(optionValue)) {
            onChange(value.filter(v => v !== optionValue));
        } else {
            onChange([...value, optionValue]);
        }
    };

    return (
        <div className="filter-chips">
            {options.map(option => {
                const active = value.includes(option.value);
                return (
                    <button
                        key={option.value}
                        type="button"
                        className={`filter-chip ${active ? 'active' : ''}`}
                        aria-pressed={active}
                        onClick={() => toggle(option.value)}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
