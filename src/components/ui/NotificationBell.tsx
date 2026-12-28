import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { userService } from '../../services/user.service';
import type { NotificationSettings } from '../../types/user.types';

// Колокольчик в сайдбаре: по клику открывает панель настроек уведомлений.
// Изменение переключателя сохраняется сразу (PUT), при ошибке - откат.
export const NotificationBell = () => {
    const [open, setOpen] = useState(false);
    const [settings, setSettings] = useState<NotificationSettings | null>(null);
    const [saving, setSaving] = useState(false);
    const wrapRef = useRef<HTMLDivElement>(null);

    // Настройки грузим один раз при первом открытии
    useEffect(() => {
        if (open && settings === null) {
            userService.getNotificationSettings()
                .then(setSettings)
                .catch(() => toast.error('Не удалось загрузить настройки уведомлений'));
        }
    }, [open, settings]);

    // Закрываем панель по клику вне неё
    useEffect(() => {
        if (!open) return;

        const handler = (event: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const update = async (field: keyof NotificationSettings, value: boolean) => {
        if (!settings || saving) return;

        const previous = settings;
        setSettings({ ...settings, [field]: value }); // оптимистичное обновление
        setSaving(true);
        try {
            await userService.updateNotificationSettings({ ...settings, [field]: value });
        } catch {
            setSettings(previous); // откат при ошибке
            toast.error('Не удалось сохранить настройки уведомлений');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="notification-wrap" ref={wrapRef}>
            <button
                type="button"
                className={`nav-item notification-bell${open ? ' active' : ''}`}
                title="Уведомления"
                onClick={() => setOpen(!open)}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
            </button>

            {open && (
                <div className="notification-panel">
                    <div className="notification-title">Уведомления</div>

                    {settings === null ? (
                        <div className="notification-loading">Загрузка...</div>
                    ) : (
                        <>
                            <label className="notification-row">
                                <span>
                                    Ответы по заявкам
                                    <small>Письмо, когда оператор отвечает в вашей заявке</small>
                                </span>
                                <span className="notif-switch">
                                    <input
                                        type="checkbox"
                                        checked={settings.requestReplies}
                                        disabled={saving}
                                        onChange={(event) => update('requestReplies', event.target.checked)}
                                    />
                                    <span className="slider" />
                                </span>
                            </label>

                            <label className="notification-row">
                                <span>
                                    Смена статуса заявки
                                    <small>Письмо, когда статус вашей заявки меняется</small>
                                </span>
                                <span className="notif-switch">
                                    <input
                                        type="checkbox"
                                        checked={settings.requestStatusChanges}
                                        disabled={saving}
                                        onChange={(event) => update('requestStatusChanges', event.target.checked)}
                                    />
                                    <span className="slider" />
                                </span>
                            </label>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};
