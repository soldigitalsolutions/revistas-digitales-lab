(function (global) {
    const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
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
        const appId = queryAppId || overrideAppId;
        const enabled = appId && (override.enabled !== false);
        configure({ appId, enabled: Boolean(enabled) });
    }

    function loadSdk() {
        if (!isConfigured() || config.sdkLoaded) {
            return Promise.resolve(isAvailable());
        }

        const existingScript = global.document.querySelector('script[data-onesignal-lab="true"]');
        if (existingScript) {
            config.sdkLoaded = true;
            return Promise.resolve(isAvailable());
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
        return isConfigured() &&
            ((typeof global.OneSignal !== 'undefined' && Boolean(global.OneSignal)) ||
             (Array.isArray(global.OneSignalDeferred) && global.OneSignalDeferred.length > 0));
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

    initializeFromSources();

    global.OneSignalConfig = Object.freeze({
        configure,
        getStatus,
        initializeFromSources,
        isAvailable,
        isConfigured,
        isValidAppId,
        loadSdk
    });
})(window);
