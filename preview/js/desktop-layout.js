(function() {
    var isDesktop = window.innerWidth >= 769;

    function createSidebar() {
        if (!isDesktop) return;

        var currentPath = window.location.pathname;
        var currentPage = currentPath.split('/').pop() || 'index.html';

        var navItems = [
            { path: 'index.html', label: '首页', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
            { path: 'banks.html', label: '题库管理', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>' },
            { path: 'add-bank.html', label: '添加题库', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>' },
            { path: 'mistakes.html', label: '错题本', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>' },
            { path: 'favorites.html', label: '收藏夹', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' },
            { path: 'profile.html', label: '个人中心', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
        ];

        var sidebarHtml = '<div class="sidebar-logo">';
        sidebarHtml += '<svg viewBox="0 0 24 24" fill="none" stroke="#2F8CFF" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>';
        sidebarHtml += '简约刷题</div>';
        sidebarHtml += '<div class="sidebar-nav">';
        for (var i = 0; i < navItems.length; i++) {
            var item = navItems[i];
            var cls = currentPage === item.path || (currentPage === '' && item.path === 'index.html') ? ' active' : '';
            sidebarHtml += '<div class="sidebar-item' + cls + '" onclick="window.location.href=\'' + item.path + '\'">';
            sidebarHtml += item.icon;
            sidebarHtml += '<span>' + item.label + '</span>';
            sidebarHtml += '</div>';
        }
        sidebarHtml += '</div>';
        sidebarHtml += '<div class="sidebar-footer">v1.0.0</div>';

        return sidebarHtml;
    }

    function wrapDesktopLayout() {
        if (!isDesktop) return;

        var loginPages = ['login.html', 'register.html'];
        var currentPage = window.location.pathname.split('/').pop() || 'index.html';

        if (loginPages.indexOf(currentPage) >= 0) {
            wrapLoginPage();
            return;
        }

        var body = document.body;
        var originalBg = body.style.background || getComputedStyle(body).backgroundColor;

        var allChildren = [];
        while (body.firstChild) {
            allChildren.push(body.firstChild);
            body.removeChild(body.firstChild);
        }

        var shell = document.createElement('div');
        shell.className = 'desktop-shell';

        var sidebar = document.createElement('div');
        sidebar.className = 'desktop-sidebar';
        sidebar.innerHTML = createSidebar();

        var main = document.createElement('div');
        main.className = 'desktop-main';

        var content = document.createElement('div');
        content.className = 'desktop-content';

        for (var i = 0; i < allChildren.length; i++) {
            content.appendChild(allChildren[i]);
        }

        main.appendChild(content);
        shell.appendChild(sidebar);
        shell.appendChild(main);
        body.appendChild(shell);

        body.style.background = '#F0F2F5';
        body.style.maxWidth = 'none';
    }

    function wrapLoginPage() {
        var body = document.body;
        var allChildren = [];
        while (body.firstChild) {
            allChildren.push(body.firstChild);
            body.removeChild(body.firstChild);
        }

        var shell = document.createElement('div');
        shell.className = 'login-shell';

        var brand = document.createElement('div');
        brand.className = 'login-brand';
        brand.innerHTML = '<div><h1>简约刷题</h1><p>智能题库管理，高效刷题备考</p></div>';

        var formPanel = document.createElement('div');
        formPanel.className = 'login-form-panel';

        var inner = document.createElement('div');
        inner.style.width = '100%';
        for (var i = 0; i < allChildren.length; i++) {
            inner.appendChild(allChildren[i]);
        }
        formPanel.appendChild(inner);

        shell.appendChild(brand);
        shell.appendChild(formPanel);
        body.appendChild(shell);

        body.style.background = 'none';
        body.style.maxWidth = 'none';
        body.style.padding = '0';
        body.style.display = 'block';
        body.style.justifyContent = 'unset';
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', wrapDesktopLayout);
    } else {
        wrapDesktopLayout();
    }

    window.addEventListener('resize', function() {
        var newIsDesktop = window.innerWidth >= 769;
        if (newIsDesktop !== isDesktop) {
            location.reload();
        }
    });
})();