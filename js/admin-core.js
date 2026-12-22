(function (global) {
    let deleteTargetId = null;
    let context;

    function magazines() {
        return context.getMagazines();
    }

    function settings() {
        return context.getSettings();
    }

    function renderAdminList() {
        const adminManageList = document.getElementById('adminManageList');
        adminManageList.innerHTML = magazines().map((magazine) => `
            <div class="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 shadow-md">
                <div class="flex justify-between items-center border-b border-slate-800 pb-2"><span class="text-sm font-bold text-slate-200 uppercase">${magazine.name}</span><span class="text-[9px] text-slate-500 uppercase bg-slate-950 px-2 py-0.5 rounded-md">ID: ${magazine.id}</span></div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input type="text" id="link-${magazine.id}" value="${magazine.link === '#' ? '' : magazine.link}" placeholder="Enlace catálogo" class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs">
                    <input type="text" id="date-${magazine.id}" value="${magazine.deadline}" placeholder="Cierre" class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs">
                    <input type="text" id="cover-${magazine.id}" value="${magazine.cover || ''}" placeholder="URL Portada" class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs">
                </div>
                <div class="flex justify-end gap-2">
                    <button onclick="updateCatalog(${magazine.id})" class="bg-orange-500 hover:bg-orange-400 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow"><i class="fas fa-save"></i> Guardar</button>
                    <button onclick="triggerDelete(${magazine.id})" class="bg-slate-800 hover:bg-rose-500 text-rose-400 px-3 py-1.5 rounded-xl text-xs"><i class="fas fa-trash-alt"></i></button>
                </div>
            </div>
        `).join('');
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

    function saveContactSettings() {
        const current = settings();
        current.phone = document.getElementById('adminPhone').value.trim();
        current.paymentText = document.getElementById('adminPaymentText').value.trim();
        current.paymentFlex = document.getElementById('adminPaymentFlex').value.trim();
        current.pass = document.getElementById('adminPassSettings').value.trim() || context.defaultPass;
        context.setSettings(current);
        renderSettings();
        context.showNotification('¡Ajustes guardados!', 'success');
    }

    function updateCatalog(id) {
        const magazine = magazines().find((item) => item.id === id);
        if (!magazine) return;

        magazine.link = document.getElementById(`link-${id}`).value.trim() || '#';
        magazine.deadline = document.getElementById(`date-${id}`).value.trim() || 'NUEVA';
        magazine.cover = document.getElementById(`cover-${id}`).value.trim();
        context.sortMagazinesByDeadline();
        context.updateAllViews();
        context.showNotification('¡Actualizado con éxito!', 'success');
    }

    function triggerDelete(id) {
        const magazine = magazines().find((item) => item.id === id);
        if (!magazine) return;

        deleteTargetId = id;
        document.getElementById('confirmTargetName').textContent = magazine.name;
        const confirmModal = document.getElementById('confirmModal');
        confirmModal.classList.remove('hidden');
        setTimeout(() => confirmModal.classList.remove('opacity-0'), 10);
    }

    function init(options) {
        context = options;

        document.getElementById('addMagazineForm').addEventListener('submit', (event) => {
            event.preventDefault();
            const nextMagazines = magazines();
            nextMagazines.push({
                id: Date.now(),
                name: document.getElementById('newMagName').value.trim(),
                link: document.getElementById('newMagLink').value.trim() || '#',
                deadline: document.getElementById('newMagDate').value.trim() || 'NUEVA',
                cover: document.getElementById('newMagCover').value.trim(),
                bg: 'bg-purple-50'
            });
            context.setMagazines(nextMagazines);
            context.sortMagazinesByDeadline();
            context.updateAllViews();
            event.currentTarget.reset();
            context.showNotification('¡Catálogo agregado!', 'success');
        });

        document.getElementById('cancelConfirmBtn').addEventListener('click', () => {
            const confirmModal = document.getElementById('confirmModal');
            confirmModal.classList.add('opacity-0');
            setTimeout(() => {
                confirmModal.classList.add('hidden');
                deleteTargetId = null;
            }, 200);
        });

        document.getElementById('acceptConfirmBtn').addEventListener('click', () => {
            if (deleteTargetId === null) return;

            context.setMagazines(magazines().filter((magazine) => magazine.id !== deleteTargetId));
            context.sortMagazinesByDeadline();
            context.updateAllViews();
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
        global.saveContactSettings = saveContactSettings;
        global.updateCatalog = updateCatalog;
        global.triggerDelete = triggerDelete;
    }

    global.AdminCore = { init };
})(window);
