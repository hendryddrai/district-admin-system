const preferenceKey = 'dams.navigation.hidden';
const app = document.querySelector('.app-layout');
const sidebar = app?.querySelector('.sidebar');
const topbar = app?.querySelector('.topbar');

if (!app || !sidebar || !topbar) {
    console.error('Unable to initialize navigation toggle: the sidebar layout is incomplete.');
} else {
    const sidebarId = sidebar.id || 'primary-navigation';
    sidebar.id = sidebarId;

    const toggle = document.createElement('button');
    toggle.className = 'navigation-toggle';
    toggle.type = 'button';
    toggle.textContent = '\u2630';
    toggle.setAttribute('aria-controls', sidebarId);
    topbar.insertBefore(toggle, topbar.firstChild);

    function setNavigationHidden(hidden) {
        app.classList.toggle('navigation-hidden', hidden);
        toggle.setAttribute('aria-expanded', String(!hidden));
        toggle.setAttribute('aria-label', hidden ? 'Show navigation' : 'Hide navigation');
        toggle.title = hidden ? 'Show navigation' : 'Hide navigation';
    }

    let isHidden = false;
    try {
        isHidden = window.localStorage.getItem(preferenceKey) === 'true';
    } catch (error) {
        console.error('Unable to read the saved navigation preference:', error);
    }
    setNavigationHidden(isHidden);

    toggle.addEventListener('click', () => {
        isHidden = !app.classList.contains('navigation-hidden');
        setNavigationHidden(isHidden);
        try {
            window.localStorage.setItem(preferenceKey, String(isHidden));
        } catch (error) {
            console.error('Unable to save the navigation preference:', error);
        }
    });
}
