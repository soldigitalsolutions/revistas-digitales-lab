(function (global) {
    const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const DEFAULT_APP_ID = 'ef954d9f-1a22-4465-a625-13ccc70f4b3c';
    const GENERAL_PAYLOAD_URL = 'https://soldigitalsolutions.github.io/revistas-digitales-lab/index.html';
    const override = global.OneSignalLabConfig || {};
    const queryParams = new URLSearchParams(global.location ? global.location.search : '');
    const config = {
        appId: '',
        enabled: false,
        labStatus: 'disabled',
        sdkLoaded: false
    };

    function isValidAppId(appId) {
        return typeof appId === 'string' && UUID_PATTERN.test(appId.trim());
    }

    function configure(nextConfig) {
        if (!nextConfig || typeof nextConfig !== 'object') return false;

        const appId = typeof nextConfig.appId === 'string' ? nextConfig.appId.trim() : config.appId;
        if (appId && !isValidAppId(appId)) return false;

        config.appId = appId;
        config.enabled = typeof nextConfig.enabled === 'boolean'
            ? nextConfig.enabled
            : Boolean(appId);
        config.labStatus = config.enabled && isValidAppId(config.appId) ? 'configured' : 'disabled';
        return true;
    }

    function initializeFromSources() {
        const overrideAppId = typeof override.appId === 'string' ? override.appId.trim() : '';
        const queryAppId = (queryParams.get('onesignal_app_id') || '').trim();
        const appId = queryAppId || overrideAppId || DEFAULT_APP_ID;
        const enabled = override.enabled !== false;
        configure({ appId, enabled: Boolean(enabled) });
    }

    function loadSdk() {
        if (!isConfigured() || config.sdkLoaded) {
            return Promise.resolve(isAvailable());
        }

        const existingScript = global.document.querySelector('script[data-onesignal-lab="true"]');
        if (existingScript && isAvailable()) {
            config.sdkLoaded = true;
            return Promise.resolve(true);
        }
        if (existingScript) {
            return new Promise((resolve) => {
                let attempts = 0;
                const check = () => {
                    attempts += 1;
                    if (isAvailable()) {
                        config.sdkLoaded = true;
                        resolve(true);
                    } else if (attempts >= 50) {
                        resolve(false);
                    } else {
                        setTimeout(check, 100);
                    }
                };
                check();
            });
        }

        global.OneSignalDeferred = global.OneSignalDeferred || [];
        global.OneSignalDeferred.push(async function (OneSignal) {
            await OneSignal.init({ appId: config.appId });
        });

        const script = global.document.createElement('script');
        script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
        script.defer = true;
        script.async = true;
        script.dataset.onesignalLab = 'true';
        return new Promise((resolve) => {
            script.onload = () => {
                config.sdkLoaded = true;
                resolve(isAvailable());
            };
            script.onerror = () => resolve(false);
            global.document.head.appendChild(script);
        });
    }

    function isConfigured() {
        return config.enabled && isValidAppId(config.appId);
    }

    function isAvailable() {
        if (!isConfigured()) return false;
        const sdk = global.OneSignal;
        return Boolean(sdk) && (
            typeof sdk.init === 'function' ||
            (typeof sdk.User === 'object' && typeof sdk.Slidedown === 'object')
        );
    }

    function getStatus() {
        if (!isConfigured()) {
            return {
                configured: false,
                available: false,
                appId: config.appId,
                label: 'Notificaciones manuales (pendiente de App ID)',
                detail: 'Deshabilitado en este laboratorio; no se cargó SDK ni App ID.'
            };
        }

        return {
            configured: true,
            available: isAvailable(),
            appId: config.appId,
            label: 'Notificaciones manuales',
            detail: isAvailable()
                ? 'Configuración disponible.'
                : 'App ID configurado, pero OneSignal no está disponible en esta página.'
        };
    }

    function joinNames(names) {
        const uniqueNames = Array.from(new Set(names.filter(Boolean)));
        if (uniqueNames.length <= 1) return uniqueNames[0] || '';
        if (uniqueNames.length === 2) return `${uniqueNames[0]} y ${uniqueNames[1]}`;
        return `${uniqueNames.slice(0, -1).join(', ')} y ${uniqueNames[uniqueNames.length - 1]}`;
    }

    function buildManualPayload(selectedCatalogs) {
        const selected = Array.isArray(selectedCatalogs) ? selectedCatalogs : [];

        if (selected.length === 1) {
            const catalog = selected[0];
            const name = catalog.name || catalog.marca || 'Catálogo';
            return {
                title: `Nueva campaña: ${name}`,
                message: `Revisa el catálogo vigente de ${name}.`,
                url: catalog.link || catalog.url_revista || ''
            };
        }

        if (selected.length > 1) {
            const names = joinNames(selected.map((catalog) => catalog.name || catalog.marca));
            return {
                title: 'Catálogos para revisar',
                message: `Hoy cierran / revisa: ${names}`,
                url: GENERAL_PAYLOAD_URL
            };
        }

        return {
            title: '',
            message: '',
            url: ''
        };
    }

    initializeFromSources();

    global.OneSignalConfig = Object.freeze({
        configure,
        getStatus,
        initializeFromSources,
        isAvailable,
        isConfigured,
        isValidAppId,
        loadSdk,
        buildManualPayload,
        GENERAL_PAYLOAD_URL,
        DEFAULT_APP_ID
    });
})(window);
