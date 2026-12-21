(function (global) {
    function downloadJson(filename, data) {
        const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], {
            type: 'application/json;charset=utf-8'
        });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 0);
    }

    function isValidCatalog(catalog) {
        return Array.isArray(catalog) &&
            catalog.length > 0 &&
            catalog.every((magazine) =>
                magazine &&
                (typeof magazine.id === 'number' || typeof magazine.id === 'string') &&
                typeof magazine.name === 'string' &&
                typeof magazine.link === 'string' &&
                typeof magazine.cover === 'string'
            );
    }

    function isValidPublicSettings(settings) {
        return settings &&
            typeof settings.phone === 'string' &&
            typeof settings.paymentText === 'string' &&
            typeof settings.paymentFlex === 'string';
    }

    function exportAdminData(magazines, settings) {
        if (!isValidCatalog(magazines)) {
            throw new Error('El catálogo no tiene una estructura válida.');
        }
        if (!isValidPublicSettings(settings)) {
            throw new Error('Los ajustes públicos no tienen una estructura válida.');
        }

        downloadJson('sol-admin-export.json', {
            catalogs: magazines,
            settings: {
                phone: settings.phone,
                paymentText: settings.paymentText,
                paymentFlex: settings.paymentFlex
            }
        });
    }

    function readJsonFile(file) {
        if (!file) return Promise.reject(new Error('No se seleccionó ningún archivo.'));
        return file.text().then((text) => JSON.parse(text));
    }

    global.AdminExport = {
        downloadJson,
        exportAdminData,
        isValidCatalog,
        isValidPublicSettings,
        readJsonFile
    };
})(window);
