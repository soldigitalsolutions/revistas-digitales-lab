(function (global) {
    // Complete these two public browser values. Never put a service_role/REST API key here.
    const SUPABASE_URL = 'https://wfqlwapuqljgqgnfsoar.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Jtrxl1jN2gLq9fYSYZp7cw_tPFCVLYb';
    const CDN_MODULE_URL = 'https://esm.sh/@supabase/supabase-js@2';

    let client = null;
    let publicClient = null;

    const loadModuleAndValidate = async () => {
        if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
            throw new Error('Configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en js/supabase-config.js.');
        }

        const supabaseModule = await import(CDN_MODULE_URL);
        const createClient = supabaseModule.createClient ||
            (supabaseModule.default && supabaseModule.default.createClient);
        if (typeof createClient !== 'function') {
            throw new Error('El módulo Supabase cargado desde CDN no expone createClient.');
        }
        return createClient;
    };

    const ready = (async () => {
        const createClient = await loadModuleAndValidate();
        client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
        return client;
    })();

    const readyPublic = (async () => {
        const createClient = await loadModuleAndValidate();
        publicClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false
            }
        });
        return publicClient;
    })();

    global.SupabaseLab = {
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY,
        ready,
        readyPublic,
        getClient: () => client,
        getPublicClient: () => publicClient
    };
})(window);
