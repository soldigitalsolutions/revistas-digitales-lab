(function (global) {
    const override = global.OneSignalLabConfig || {};
    const config = {
        appId: typeof override.appId === 'string' ? override.appId : '',
        enabled: override.enabled === true,
        labStatus: override.enabled === true ? 'configured' : 'disabled'
    };

    function configure(nextConfig) {
        if (!nextConfig || typeof nextConfig !== 'object') return false;

        if (typeof nextConfig.appId === 'string') {
            config.appId = nextConfig.appId.trim();
        }
        if (typeof nextConfig.enabled === 'boolean') {
            config.enabled = nextConfig.enabled;
        }
        config.labStatus = config.enabled && config.appId ? 'configured' : 'disabled';
        return true;
    }

    function isConfigured() {
        return config.enabled &&
            typeof config.appId === 'string' &&
            config.appId.trim().length > 0;
    }

    function isAvailable() {
        return isConfigured() &&
            typeof global.OneSignal !== 'undefined' &&
            Boolean(global.OneSignal);
    }

    function getStatus() {
        if (!isConfigured()) {
            return {
                configured: false,
                available: false,
                label: 'Notificaciones manuales (pendiente de App ID)',
                detail: 'Deshabilitado en este laboratorio; no se cargó SDK ni App ID.'
            };
        }

        return {
            configured: true,
            available: isAvailable(),
            label: 'Notificaciones manuales',
            detail: isAvailable()
                ? 'Configuración disponible.'
                : 'App ID configurado, pero OneSignal no está disponible en esta página.'
        };
    }

    global.OneSignalConfig = Object.freeze({
        configure,
        getStatus,
        isAvailable,
        isConfigured
    });
})(window);
