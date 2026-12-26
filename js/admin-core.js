(function (global) {
    let deleteTargetId = null;
    let context;
    const DRAFT_KEY = 'sol_admin_draft_v1';
    const CARD_DRAFT_PREFIX = 'sol_admin_catalog_draft_v1:';

    function cardDraftKey(id) {
        return `${CARD_DRAFT_PREFIX}${String(id)}`;
    }

    function loadCardDraft(id) {
        try {
            const raw = sessionStorage.getItem(cardDraftKey(id));
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            console.warn('No se pudo leer el borrador de la tarjeta:', error);
            return null;
        }
    }

    function saveCardDraft(id, draft) {
        try {
            sessionStorage.setItem(cardDraftKey(id), JSON.stringify(draft));
        } catch (error) {
            console.warn('No se pudo guardar el borrador de la tarjeta:', error);
        }
    }

    function clearCardDraft(id) {
        try {
            sessionStorage.removeItem(cardDraftKey(id));
        } catch (error) {
            console.warn('No se pudo borrar el borrador de la tarjeta:', error);
        }
    }

    function discardCatalogDraft(id) {
        clearCardDraft(id);
        context.updateAllViews();
        context.showNotification('Borrador descartado', 'info');
    }

    function hasCardDrafts() {
        try {
            return Object.keys(sessionStorage).some((key) => key.startsWith(CARD_DRAFT_PREFIX));
        } catch (error) {
            return false;
        }
    }

    function publicSettings(settingsValue) {
        return {
            phone: settingsValue.phone,
            paymentText: settingsValue.paymentText,
            paymentFlex: settingsValue.paymentFlex
        };
    }

    function isValidCatalog(catalog) {
        return global.AdminExport ? global.AdminExport.isValidCatalog(catalog) :
            Array.isArray(catalog) && catalog.length > 0;
    }

    function isValidSettings(settingsValue) {
        return global.AdminExport ? global.AdminExport.isValidPublicSettings(settingsValue) :
            settingsValue &&
            typeof settingsValue.phone === 'string' &&
            typeof settingsValue.paymentText === 'string' &&
            typeof settingsValue.paymentFlex === 'string';
    }

    function saveDraft() {
        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify({
                catalogs: magazines(),
                settings: publicSettings(settings())
            }));
            return true;
        } catch (error) {
            console.warn('No se pudo guardar el borrador local:', error);
            return false;
        }
    }

    function loadDraft() {
        try {
            const rawDraft = localStorage.getItem(DRAFT_KEY);
            if (!rawDraft) return null;
            const draft = JSON.parse(rawDraft);
            if (!isValidCatalog(draft.catalogs) || !isValidSettings(draft.settings)) return null;
            return draft;
        } catch (error) {
            console.warn('No se pudo leer el borrador local:', error);
            return null;
        }
    }

    function clearDraft() {
        try {
            localStorage.removeItem(DRAFT_KEY);
        } catch (error) {
            console.warn('No se pudo borrar el borrador local:', error);
        }
    }

    function magazines() {
        if (!context || typeof context.getMagazines !== 'function') return [];
        return context.getMagazines() || [];
    }

    function settings() {
        if (!context || typeof context.getSettings !== 'function') {
            return { phone: '', paymentText: '', paymentFlex: '', pass: '' };
        }
        return context.getSettings() || { phone: '', paymentText: '', paymentFlex: '', pass: '' };
    }

    function renderAdminList() {
        const adminManageList = document.getElementById('adminManageList');
        if (!adminManageList) return;
        if (!context || typeof context.getMagazines !== 'function') {
            adminManageList.innerHTML = '';
            return;
        }
        adminManageList.innerHTML = magazines().map((magazine) => {
            const draft = loadCardDraft(magazine.id);
            const link = draft && Object.prototype.hasOwnProperty.call(draft, 'link') ? draft.link : (magazine.link === '#' ? '' : magazine.link);
            const deadline = draft && Object.prototype.hasOwnProperty.call(draft, 'deadline') ? draft.deadline : (magazine.deadline || '');
            const cover = draft && Object.prototype.hasOwnProperty.call(draft, 'cover') ? draft.cover : (magazine.cover || '');
            const active = draft && Object.prototype.hasOwnProperty.call(draft, 'active') ? draft.active : magazine.active !== false;
            return `
            <div class="bg-slate-900 border border-slate-600 p-4 rounded-2xl flex flex-col gap-3 shadow-md">
                <div class="flex justify-between items-center border-b border-slate-700 pb-2">
                    <div>
                        <span class="text-sm font-bold text-slate-100 uppercase">${magazine.name}</span>
                        <span class="block text-[9px] text-slate-400 mt-1">ID: ${magazine.id}</span>
                    </div>
                    <label class="inline-flex items-center gap-2 text-xs text-slate-200">
                        <input type="checkbox" id="active-${magazine.id}" ${active ? 'checked' : ''} onchange="setCatalogPublished('${String(magazine.id).replace(/'/g, "\\'")}', this.checked)" class="accent-orange-500">
                        Publicada (visible)
                    </label>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label class="text-xs text-slate-300">Enlace
                        <input type="text" id="link-${magazine.id}" value="${link}" placeholder="Enlace catálogo" class="card-draft-field mt-1 w-full px-3 py-2 bg-slate-950 border border-slate-600 rounded-xl text-white text-xs" data-card-id="${magazine.id}" data-field="link">
                    </label>
                    <label class="text-xs text-slate-300">Cierre (opcional)
                        <input type="text" id="date-${magazine.id}" value="${deadline}" placeholder="Ej. 7 enero" class="card-draft-field mt-1 w-full px-3 py-2 bg-slate-950 border border-slate-600 rounded-xl text-white text-xs" data-card-id="${magazine.id}" data-field="deadline">
                    </label>
                    <label class="text-xs text-slate-300">URL portada
                        <input type="text" id="cover-${magazine.id}" value="${cover}" placeholder="URL Portada" class="card-draft-field mt-1 w-full px-3 py-2 bg-slate-950 border border-slate-600 rounded-xl text-white text-xs" data-card-id="${magazine.id}" data-field="cover">
                    </label>
                </div>
                <div class="flex justify-end items-center gap-2">
                    <span id="save-status-${magazine.id}" class="text-xs ${draft ? 'text-amber-300' : 'text-emerald-300'}">${draft ? 'Cambios sin guardar' : ''}</span>
                    ${draft ? `<button type="button" onclick="discardCatalogDraft('${String(magazine.id).replace(/'/g, "\\'")}')" class="text-xs text-slate-300 hover:text-white underline">Descartar borrador</button>` : ''}
                    <button onclick="updateCatalog('${String(magazine.id).replace(/'/g, "\\'")}')" class="bg-orange-500 hover:bg-orange-400 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow"><i class="fas fa-save"></i> Guardar cambios</button>
                    <button onclick="triggerDelete('${String(magazine.id).replace(/'/g, "\\'")}')" class="bg-slate-800 hover:bg-rose-500 text-rose-400 px-3 py-1.5 rounded-xl text-xs"><i class="fas fa-trash-alt"></i></button>
                </div>
            </div>
        `; }).join('');

        adminManageList.querySelectorAll('.card-draft-field').forEach((field) => {
            field.addEventListener('input', () => {
                const id = field.dataset.cardId;
                const existing = loadCardDraft(id) || {};
                existing[field.dataset.field] = field.value;
                saveCardDraft(id, existing);
                const status = document.getElementById(`save-status-${id}`);
                if (status) {
                    status.textContent = 'Cambios sin guardar';
                    status.className = 'text-xs text-amber-300';
                }
            });
        });
    }

    function renderSettings() {
        const current = settings();
        document.getElementById('paymentTextDisplay').textContent = current.paymentText;
        document.getElementById('paymentFlexDisplay').textContent = current.paymentFlex;
        document.getElementById('adminPhone').value = current.phone;
        document.getElementById('adminPaymentText').value = current.paymentText;
        document.getElementById('adminPaymentFlex').value = current.paymentFlex;
        document.getElementById('adminPassSettings').value = current.pass || context.defaultPass;
    }

    async function saveContactSettings() {
        const current = settings();
        const previous = { ...current };
        current.phone = document.getElementById('adminPhone').value.trim();
        current.paymentText = document.getElementById('adminPaymentText').value.trim();
        current.paymentFlex = document.getElementById('adminPaymentFlex').value.trim();
        current.pass = document.getElementById('adminPassSettings').value.trim() || context.defaultPass;
        context.setSettings(current);
        renderSettings();
        saveDraft();
        let persisted = { ok: true };
        if (context.persistSettings) persisted = await context.persistSettings(current);
        if (!persisted || persisted.ok === false) {
            context.setSettings(previous);
            renderSettings();
            const error = persisted && persisted.error ? persisted.error : new Error('No se pudieron guardar los ajustes.');
            context.showNotification(error.message || 'No se pudieron guardar los ajustes.', 'error');
            return;
        }
        context.showNotification('¡Ajustes guardados!', 'success');
    }

    async function updateCatalog(id) {
        const magazine = magazines().find((item) => String(item.id) === String(id));
        if (!magazine) return;

        const previousLink = magazine.link;
        const previousDeadline = magazine.deadline;
        const previousFechaCierre = magazine.fecha_cierre;
        const previousCover = magazine.cover;
        magazine.link = document.getElementById(`link-${id}`).value.trim() || '#';
        const closure = context.normalizeClosureDate
            ? context.normalizeClosureDate(document.getElementById(`date-${id}`).value)
            : { display: document.getElementById(`date-${id}`).value.trim(), iso: null };
        magazine.deadline = closure.display;
        magazine.fecha_cierre = closure.iso;
        magazine.cover = document.getElementById(`cover-${id}`).value.trim();
        context.sortMagazinesByDeadline();
        context.updateAllViews();
        saveDraft();
        let persisted = { ok: true };
        if (context.persistMagazines) persisted = await context.persistMagazines(magazines());
        const status = document.getElementById(`save-status-${id}`);
        if (!persisted || persisted.ok === false) {
            magazine.link = previousLink;
            magazine.deadline = previousDeadline;
            magazine.fecha_cierre = previousFechaCierre;
            magazine.cover = previousCover;
            context.updateAllViews();
            const error = persisted && persisted.error
                ? persisted.error
                : new Error('No se pudo guardar en Supabase.');
            context.showNotification(error.message || 'No se pudo guardar en Supabase.', 'error');
            return;
        }
        clearCardDraft(id);
        if (status) {
            status.textContent = 'Cambios guardados en Supabase';
            setTimeout(() => { status.textContent = ''; }, 4000);
        }
        context.showNotification('¡Actualizado con éxito!', 'success');
    }

    async function setCatalogPublished(id, published) {
        const magazine = magazines().find((item) => String(item.id) === String(id));
        if (!magazine) return;
        const previousPublished = magazine.active !== false;
        magazine.active = published;
        saveDraft();
        let persisted = { ok: true };
        if (context.persistMagazines) persisted = await context.persistMagazines(magazines());
        if (!persisted || persisted.ok === false) {
            magazine.active = previousPublished;
            context.updateAllViews();
            const error = persisted && persisted.error
                ? persisted.error
                : new Error('No se pudo actualizar Publicada (visible).');
            context.showNotification(error.message || 'No se pudo actualizar Publicada (visible).', 'error');
            return;
        }
        clearCardDraft(id);
        context.showNotification(published ? 'Revista publicada' : 'Revista ocultada', 'success');
    }

    function triggerDelete(id) {
        const magazine = magazines().find((item) => String(item.id) === String(id));
        if (!magazine) return;

        deleteTargetId = id;
        document.getElementById('confirmTargetName').textContent = magazine.name;
        const confirmModal = document.getElementById('confirmModal');
        confirmModal.classList.remove('hidden');
        setTimeout(() => confirmModal.classList.remove('opacity-0'), 10);
    }

    function init(options) {
        context = options;
        if (!context || typeof context.getMagazines !== 'function') {
            context = null;
            throw new Error('AdminCore.init requiere getMagazines.');
        }

        let isAddingMagazine = false;
        document.getElementById('addMagazineForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            if (isAddingMagazine) return;

            const submitButton = document.getElementById('addMagazineSubmit');
            const form = event.currentTarget;
            isAddingMagazine = true;
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = 'Guardando...';
                submitButton.style.cursor = 'wait';
            }

            let addedMagazineId = null;
            const timeoutError = new Error('La operación de guardado excedió 10 segundos.');
            const timeoutPromise = new Promise((resolve, reject) => {
                setTimeout(() => reject(timeoutError), 10000);
            });

            try {
                await Promise.race([timeoutPromise, (async () => {
                    const nextMagazines = magazines();
                    const closure = context.normalizeClosureDate
                        ? context.normalizeClosureDate(document.getElementById('newMagDate').value)
                        : { display: document.getElementById('newMagDate').value.trim(), iso: null };
                    const addedMagazine = {
                        id: global.crypto && typeof global.crypto.randomUUID === 'function'
                            ? global.crypto.randomUUID()
                            : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                        name: document.getElementById('newMagName').value.trim(),
                        link: document.getElementById('newMagLink').value.trim() || '#',
                        deadline: closure.display,
                        cover: document.getElementById('newMagCover').value.trim(),
                        bg: 'bg-purple-50',
                        fecha_cierre: closure.iso,
                        active: false,
                        orden: nextMagazines.length
                    };
                    addedMagazineId = addedMagazine.id;
                    nextMagazines.push(addedMagazine);
                    context.setMagazines(nextMagazines);
                    context.sortMagazinesByDeadline();
                    context.updateAllViews();
                    saveDraft();

                    let persisted = { ok: true };
                    if (context.persistMagazines) persisted = await context.persistMagazines(magazines());
                    if (!persisted || persisted.ok === false) {
                        throw (persisted && persisted.error) || new Error('No se pudo agregar la revista.');
                    }

                    if (typeof context.updateAllViews === 'function') context.updateAllViews();
                    form.reset();
                    context.showNotification('Revista agregada en borrador', 'success');
                })()]);
            } catch (error) {
                if (addedMagazineId) {
                    context.setMagazines(magazines().filter((magazine) => String(magazine.id) !== String(addedMagazineId)));
                    context.updateAllViews();
                }
                context.showNotification(error.message || 'No se pudo agregar la revista.', 'error');
            } finally {
                isAddingMagazine = false;
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = 'Agregar al kiosco';
                    submitButton.style.cursor = '';
                }
            }
        });

        document.getElementById('cancelConfirmBtn').addEventListener('click', () => {
            const confirmModal = document.getElementById('confirmModal');
            confirmModal.classList.add('opacity-0');
            setTimeout(() => {
                confirmModal.classList.add('hidden');
                deleteTargetId = null;
            }, 200);
        });

        document.getElementById('acceptConfirmBtn').addEventListener('click', async () => {
            if (deleteTargetId === null) return;

            const deletedMagazine = magazines().find((magazine) => String(magazine.id) === String(deleteTargetId));
            context.setMagazines(magazines().filter((magazine) => String(magazine.id) !== String(deleteTargetId)));
            context.sortMagazinesByDeadline();
            context.updateAllViews();
            saveDraft();
            let persisted = { ok: true };
            if (context.persistMagazines) persisted = await context.persistMagazines(magazines(), deleteTargetId);
            if (!persisted || persisted.ok === false) {
                if (deletedMagazine) {
                    const restored = magazines();
                    restored.push(deletedMagazine);
                    context.setMagazines(restored);
                    context.updateAllViews();
                }
                const error = persisted && persisted.error ? persisted.error : new Error('No se pudo eliminar la revista.');
                context.showNotification(error.message || 'No se pudo eliminar la revista.', 'error');
                return;
            }
            context.showNotification('Eliminado correctamente', 'info');
            const confirmModal = document.getElementById('confirmModal');
            confirmModal.classList.add('opacity-0');
            setTimeout(() => {
                confirmModal.classList.add('hidden');
                deleteTargetId = null;
            }, 200);
        });

        global.renderAdminList = renderAdminList;
        global.renderSettings = renderSettings;
        if (global.AdminCore) global.AdminCore.renderSettings = renderSettings;
        global.saveContactSettings = saveContactSettings;
        global.updateCatalog = updateCatalog;
        global.triggerDelete = triggerDelete;
        global.setCatalogPublished = setCatalogPublished;
        global.discardCatalogDraft = discardCatalogDraft;

        const draft = context.loadLocalDraft === false ? null : loadDraft();
        if (draft) {
            context.setMagazines(draft.catalogs);
            context.setSettings(Object.assign({}, draft.settings, { pass: settings().pass || context.defaultPass }));
            context.updateAllViews();
        }
    }

    global.AdminCore = {
        renderAdminList,
        renderSettings,
        loadCardDraft,
        saveCardDraft,
        clearCardDraft,
        hasCardDrafts,
        clearDraft,
        loadDraft,
        saveDraft,
        init
    };
})(window);
