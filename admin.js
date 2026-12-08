/**
 * Admin Dashboard - UI Behavior and Helpers
 * Contains toast notifications, event handlers, and UI interaction logic
 * Manages dynamic content loading and user interface updates
 */
// Toast notification function
function showToast(message, isError = false) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    toast.classList.toggle("error", Boolean(isError));
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
        toast.classList.remove("error");
    }, 2200);
}

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // DELETE CONFIRMATION MODALS - GLOBAL ESCAPE KEY
    // ==========================================
    (function initDeleteModalEscapeKeys() {
        // Modals that close by removing 'show'
        const showModals = [
            'deleteItemModal',
            'deleteBeverageModal',
            'deleteCakeModal',
            'addItemModal',
            'addBeverageModal'
        ];
        // Modals that close by adding 'hidden'
        const hiddenModals = [
            'deleteMenuModal',
            'deleteWasteModal',
            'deleteBreakageModal',
            'addWasteModal',
            'wasteHistoryModal',
            'wasteExportChoiceModal',
            'addBreakageModal',
            'breakageHistoryModal',
            'exportChoiceModal',
            'addDeliveryModal',
            'deliveryHistoryModal',
            'deleteDeliveryModal',
            'addMenuModal',
            'addUserModal',
            'logoutConfirmModal'
        ];

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            showModals.forEach((id) => {
                const modal = document.getElementById(id);
                if (modal && modal.classList.contains('show')) {
                    modal.classList.remove('show');
                    delete modal.dataset.pendingDeleteId;
                }
            });
            hiddenModals.forEach((id) => {
                const modal = document.getElementById(id);
                if (modal && !modal.classList.contains('hidden')) {
                    modal.classList.add('hidden');
                    delete modal.dataset.pendingDeleteId;
                    // Reset Add/Edit mode flags so a cancelled Edit never leaks into the next Add
                    if (id === 'addWasteModal') {
                        const f = document.getElementById('editWasteId');
                        if (f) f.value = '';
                        modal.dataset.isBeginningInventory = '0';
                    } else if (id === 'addBreakageModal') {
                        const f = document.getElementById('editBreakageId');
                        if (f) f.value = '';
                    } else if (id === 'addDeliveryModal') {
                        const f = document.getElementById('editDeliveryId');
                        if (f) f.value = '';
                        const form = document.getElementById('addDeliveryForm');
                        if (form) delete form.dataset.inventoryId;
                        modal.dataset.isBeginningInventory = '0';
                        const t = document.getElementById('deliveryModalTitle');
                        if (t) t.textContent = 'Add New Menu';
                    } else if (id === 'addMenuModal') {
                        const f = document.getElementById('editMenuId');
                        if (f) f.value = '';
                        const t = document.getElementById('menuModalTitle');
                        if (t) t.textContent = 'Add New Menu';
                    }
                }
            });
        });
    })();

    // ==========================================
    // CUSTOM CALENDAR POPOVER
    // ==========================================
    (function initCustomCalendar() {
        // Create calendar popover element
        const calendar = document.createElement('div');
        calendar.className = 'custom-calendar-popover hidden';
        calendar.innerHTML = `
            <div class="calendar-header">
                <button type="button" class="calendar-nav" data-nav="prev" aria-label="Previous month">&lsaquo;</button>
                <div class="calendar-title">
                    <span class="calendar-month"></span>
                    <span class="calendar-year"></span>
                </div>
                <button type="button" class="calendar-nav" data-nav="next" aria-label="Next month">&rsaquo;</button>
            </div>
            <div class="calendar-grid">
                <div class="calendar-weekdays"></div>
                <div class="calendar-days"></div>
            </div>
            <div class="calendar-footer">
                <button type="button" class="calendar-today-btn">Today</button>
                <button type="button" class="calendar-clear-btn hidden">Clear</button>
            </div>
        `;
        document.body.appendChild(calendar);

        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
        const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        let currentDate = new Date();
        let targetInput = null;
        let selectedDate = null;

        // Render weekday headers
        const weekdaysEl = calendar.querySelector('.calendar-weekdays');
        weekdaysEl.innerHTML = weekdayNames.map(d => `<div>${d}</div>`).join('');

        function renderCalendar(date) {
            const year = date.getFullYear();
            const month = date.getMonth();
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            calendar.querySelector('.calendar-month').textContent = monthNames[month];
            calendar.querySelector('.calendar-year').textContent = year;

            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const prevMonthDays = new Date(year, month, 0).getDate();

            let html = '';
            // Previous month trailing days
            for (let i = firstDay - 1; i >= 0; i--) {
                const day = prevMonthDays - i;
                const d = new Date(year, month - 1, day);
                html += `<button type="button" class="calendar-day other-month" data-date="${formatDateKey(d)}">${day}</button>`;
            }
            // Current month days
            for (let day = 1; day <= daysInMonth; day++) {
                const d = new Date(year, month, day);
                const isToday = d.getTime() === today.getTime();
                const isSelected = selectedDate && d.getTime() === selectedDate.getTime();
                let cls = 'calendar-day';
                if (isToday) cls += ' today';
                if (isSelected) cls += ' selected';
                if (isToday && isSelected) cls += ' today-selected';
                html += `<button type="button" class="${cls}" data-date="${formatDateKey(d)}">${day}</button>`;
            }
            // Next month leading days
            const totalCells = firstDay + daysInMonth;
            const nextMonthCells = (7 - (totalCells % 7)) % 7;
            for (let day = 1; day <= nextMonthCells; day++) {
                const d = new Date(year, month + 1, day);
                html += `<button type="button" class="calendar-day other-month" data-date="${formatDateKey(d)}">${day}</button>`;
            }

            calendar.querySelector('.calendar-days').innerHTML = html;
        }

        function formatDateKey(date) {
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        function parseDateKey(key) {
            const [y, m, d] = key.split('-').map(Number);
            return new Date(y, m - 1, d);
        }

        function openCalendar(input) {
            targetInput = input;
            selectedDate = input.value ? parseDateKey(input.value) : null;
            currentDate = selectedDate ? new Date(selectedDate) : new Date();
            currentDate.setDate(1);

            renderCalendar(currentDate);
            // Must be visible before measuring for correct popover dimensions
            calendar.classList.remove('hidden');
            positionCalendar(input);

            // Focus the selected day (or today) for keyboard navigation
            const focusTarget = calendar.querySelector('.calendar-day.selected')
                || calendar.querySelector('.calendar-day.today')
                || calendar.querySelector('.calendar-day:not(.other-month)');
            if (focusTarget) focusTarget.focus();
        }

        function closeCalendar() {
            calendar.classList.add('hidden');
            targetInput = null;
        }

        function positionCalendar(input) {
            const rect = input.getBoundingClientRect();
            // Position is fixed: coordinates are viewport-relative, no scroll offsets
            const calRect = calendar.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const gap = 4;

            let top = rect.bottom + gap;
            let left = rect.left;

            // Flip up if no space below
            if (top + calRect.height > viewportHeight) {
                top = rect.top - calRect.height - gap;
            }

            // Keep within horizontal viewport
            if (left + calRect.width > viewportWidth) {
                left = viewportWidth - calRect.width - gap;
            }
            if (left < gap) {
                left = gap;
            }
            if (top < gap) {
                top = gap;
            }

            calendar.style.top = `${top}px`;
            calendar.style.left = `${left}px`;
        }

        function selectDate(date) {
            if (!targetInput) return;
            const key = formatDateKey(date);
            targetInput.value = key;

            // Dispatch events so existing listeners keep working
            targetInput.dispatchEvent(new Event('input', { bubbles: true }));
            targetInput.dispatchEvent(new Event('change', { bubbles: true }));

            closeCalendar();
        }

        // Event delegation for calendar clicks
        calendar.addEventListener('click', (e) => {
            const dayBtn = e.target.closest('.calendar-day');
            if (dayBtn) {
                selectDate(parseDateKey(dayBtn.dataset.date));
                return;
            }
            const navBtn = e.target.closest('.calendar-nav');
            if (navBtn) {
                const dir = navBtn.dataset.nav;
                currentDate.setMonth(currentDate.getMonth() + (dir === 'next' ? 1 : -1));
                renderCalendar(currentDate);
                return;
            }
            if (e.target.classList.contains('calendar-today-btn')) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                selectDate(today);
                return;
            }
            if (e.target.classList.contains('calendar-clear-btn')) {
                if (targetInput) {
                    targetInput.value = '';
                    targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                    targetInput.dispatchEvent(new Event('change', { bubbles: true }));
                }
                closeCalendar();
                return;
            }
        });

        // Keyboard navigation
        calendar.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                const focused = calendar.querySelector('.calendar-day:focus, .calendar-today-btn:focus');
                if (focused) {
                    e.preventDefault();
                    if (focused.classList.contains('calendar-day')) {
                        selectDate(parseDateKey(focused.dataset.date));
                    } else if (focused.classList.contains('calendar-today-btn')) {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        selectDate(today);
                    }
                }
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                const focused = calendar.querySelector('.calendar-day:focus');
                if (focused) {
                    e.preventDefault();
                    const days = Array.from(calendar.querySelectorAll('.calendar-day:not(.other-month)'));
                    const idx = days.indexOf(focused);
                    let newIdx = idx;
                    if (e.key === 'ArrowLeft') newIdx = idx - 1;
                    else if (e.key === 'ArrowRight') newIdx = idx + 1;
                    else if (e.key === 'ArrowUp') newIdx = idx - 7;
                    else if (e.key === 'ArrowDown') newIdx = idx + 7;
                    if (newIdx >= 0 && newIdx < days.length) days[newIdx].focus();
                }
            }
        });

        // Close on outside click
        document.addEventListener('mousedown', (e) => {
            if (!calendar.classList.contains('hidden') &&
                !calendar.contains(e.target) &&
                !(targetInput && (targetInput === e.target || targetInput.contains(e.target)))) {
                closeCalendar();
            }
        });

        // Close on Escape even when focus is on the date input
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !calendar.classList.contains('hidden')) {
                closeCalendar();
            }
        });

        // Close on scroll/resize
        window.addEventListener('scroll', () => {
            if (!calendar.classList.contains('hidden') && targetInput) {
                positionCalendar(targetInput);
            }
        }, { passive: true });
        window.addEventListener('resize', () => {
            if (!calendar.classList.contains('hidden') && targetInput) {
                positionCalendar(targetInput);
            }
        });

        // Expose for any input[type="date"] - attach click handler to open custom calendar
        function attachToAllDateInputs() {
            document.querySelectorAll('input[type="date"]').forEach(input => {
                if (input.dataset.calendarAttached) return;
                input.dataset.calendarAttached = 'true';

                // Prevent native picker
                input.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (calendar.classList.contains('hidden')) {
                        openCalendar(input);
                    }
                }, { passive: false });
            });
        }

        // Initial attach
        attachToAllDateInputs();

        // Re-attach for dynamically added content (e.g., modals)
        const observer = new MutationObserver(() => attachToAllDateInputs());
        observer.observe(document.body, { childList: true, subtree: true });

        // Also hide native calendar indicator via CSS (already done in admin.css)
    })();

    // ==========================================
    // 1. GET HTML ELEMENTS
    // ==========================================

    const sidebar = document.getElementById("sidebar");
    const mainContent = document.getElementById("mainContent");
    const menuToggle = document.getElementById("menuToggle");
    const logoutLink = document.getElementById("logoutLink");
    const overlay = document.getElementById("sidebarOverlay");

    const pageTitle = document.getElementById("pageTitle");

    const mobileQuery = window.matchMedia("(max-width: 760px)");


    // ==========================================
    // 2. PAGE CONFIGURATION
    // ==========================================

    const pageNames = {
        dashboard: "Dashboard",
        kitchen: "Kitchen",
        beverage: "Beverage",
        "cake-pastry": "Cake & Pastry",
        "waste-log": "Waste Log",
        "staff-breakage-log": "Staff Breakage Log",
        "delivery-management": "Delivery Orders",
        menu: "Menu",
        "stock-alerts": "Stock Alerts",
        "transaction-history": "Transaction History",
        "cashier-duty": "Cashier Duty",
        "daily-inventory": "Daily Inventory",
        settings: "Settings"
    };


    // ==========================================
    // 3. PAGE ID MAPPING
    // ==========================================

    const pageIds = {
        dashboard: "dashboardPage",
        kitchen: "kitchenPage",
        beverage: "beveragePage",
        "cake-pastry": "cakePastryPage",
        "waste-log": "wasteLogPage",
        "staff-breakage-log": "staffBreakageLogPage",
        "delivery-management": "deliveryManagementPage",
        menu: "menuPage",
        "stock-alerts": "stockAlertsPage",
        "transaction-history": "transactionsPage",
        "cashier-duty": "cashierDutyPage",
        "daily-inventory": "dailyInventoryPage",
        settings: "settingsPage"
    };


    // ==========================================
    // 4. AUTOMATIC DATE
    // ==========================================

    function updateDate() {

        if (!pageTitle) return;

        const today = new Date();

        const dayName = today.toLocaleDateString("en-PH", {
            weekday: "long"
        });

        const dateText = today.toLocaleDateString("en-PH", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });

        pageTitle.innerHTML =
            `${dayName}, <span>${dateText}</span>`;

    }

    updateDate();


    // ==========================================
    // 5. CLOSE ALL DROPDOWNS
    // ==========================================

    function closeAllDropdowns() {

        document.querySelectorAll(".submenu").forEach(submenu => {
            submenu.classList.remove("open");
        });

        document.querySelectorAll(".dropdown-main-link").forEach(button => {

            button.setAttribute("aria-expanded", "false");

        });

    }


    // ==========================================
    // 6. SIDEBAR COLLAPSE / EXPAND
    // ==========================================

    function toggleSidebar() {

        if (!sidebar) return;

        // MOBILE SIDEBAR
        if (mobileQuery.matches) {

            const isOpening =
                !sidebar.classList.contains("mobile-open");

            sidebar.classList.toggle("mobile-open", isOpening);

            overlay?.classList.toggle("show", isOpening);

            menuToggle?.setAttribute(
                "aria-expanded",
                String(isOpening)
            );

            menuToggle?.setAttribute(
                "aria-label",
                isOpening
                    ? "Close navigation menu"
                    : "Open navigation menu"
            );

            return;

        }


        // DESKTOP SIDEBAR
        sidebar.classList.toggle("collapsed");

        const isCollapsed =
            sidebar.classList.contains("collapsed");

        document.body.classList.toggle(
            "sidebar-is-collapsed",
            isCollapsed
        );

        mainContent?.classList.toggle(
            "sidebar-collapsed",
            isCollapsed
        );


        // Toggle icon between double left chevron and hamburger menu
        const menuIcon = menuToggle?.querySelector("i");

        if (menuIcon) {

            menuIcon.className = isCollapsed
                ? "bx bx-menu"
                : "bx bx-chevrons-left";

        }


        menuToggle?.setAttribute(
            "aria-expanded",
            String(!isCollapsed)
        );

        menuToggle?.setAttribute(
            "aria-label",
            isCollapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
        );


        // Close dropdowns when sidebar collapses
        if (isCollapsed) {
            closeAllDropdowns();
        }

    }

    menuToggle?.addEventListener("click", toggleSidebar);


    // ==========================================
    // 7. MOBILE SIDEBAR OVERLAY
    // ==========================================

    function closeMobileSidebar() {

        sidebar?.classList.remove("mobile-open");

        overlay?.classList.remove("show");

        menuToggle?.setAttribute(
            "aria-expanded",
            "false"
        );

        menuToggle?.setAttribute(
            "aria-label",
            "Open navigation menu"
        );

    }

    overlay?.addEventListener("click", closeMobileSidebar);


    // ==========================================
    // RESET SIDEBAR WHEN SCREEN SIZE CHANGES
    // ==========================================

    mobileQuery.addEventListener("change", () => {

        sidebar?.classList.remove(
            "mobile-open",
            "collapsed"
        );

        document.body.classList.remove("sidebar-is-collapsed");

        mainContent?.classList.remove("sidebar-collapsed");

        overlay?.classList.remove("show");

        closeAllDropdowns();

        menuToggle?.setAttribute("aria-expanded", "true");

        menuToggle?.setAttribute(
            "aria-label",
            "Collapse sidebar"
        );

        const menuIcon = menuToggle?.querySelector("i");

        if (menuIcon) {
            menuIcon.className = "bx bx-chevrons-left";
        }

    });


    // ==========================================
    // 8. NAVIGATION ELEMENTS
    // ==========================================

    const inventoryPages = [
        "kitchen",
        "beverage",
        "cake-pastry",
        "waste-log",
        "staff-breakage-log"
    ];

    const reportPages = [
        "transaction-history",
        "cashier-duty",
        "daily-inventory"
    ];


    // ==========================================
    // 9. RESET NAVIGATION INDICATORS
    // ==========================================

    function resetNavigation() {

        // Remove all active indicators
        document.querySelectorAll(
            ".navigation .nav-link"
        ).forEach(link => {

            link.classList.remove("active", "parent-active");

        });


        // Remove active submenu
        document.querySelectorAll(".submenu a").forEach(link => {

            link.classList.remove("active");

        });


        // Close all dropdowns
        closeAllDropdowns();


        // Remove dropdown active states
        document.querySelectorAll(".dropdown-main-link").forEach(button => {

            button.classList.remove("active", "parent-active");

            button.setAttribute("aria-expanded", "false");

        });

    }


    // ==========================================
    // 10. SHOW / NAVIGATE PAGES
    // ==========================================

    function showPage(pageKey) {

        // Get the selected page ID
        const targetId = pageIds[pageKey];

        // Stop if the page key is invalid
        if (!targetId) {

            console.warn("Invalid page key:", pageKey);

            return;

        }

        // Get the selected HTML section
        const targetPage = document.getElementById(targetId);

        // Stop if the HTML section does not exist
        if (!targetPage) {

            console.warn(
                "Page section not found:",
                pageKey,
                targetId
            );

            return;

        }


        // ======================================
        // HIDE ALL PAGES
        // ======================================

        Object.values(pageIds).forEach(id => {

            const page = document.getElementById(id);

            if (page) {
                page.classList.add("hidden");
            }

        });


        // ======================================
        // SHOW SELECTED PAGE
        // ======================================

        targetPage.classList.remove("hidden");


        // ======================================
        // UPDATE PAGE HEADING
        // ======================================

        if (pageTitle) {

            if (pageKey === "dashboard") {

                updateDate();
                // Load dashboard data from API when dashboard is shown
                if (window.adminAPI && window.adminAPI.loadDashboardData) {
                    window.adminAPI.loadDashboardData().then(() => {
                        renderDashboard();
                    });
                }

            } else {

                pageTitle.textContent =
                    pageNames[pageKey] || "Section";

            }

        }


        // ======================================
        // RESET NAVIGATION INDICATORS
        // ======================================

        resetNavigation();


        // ======================================
        // FIND SELECTED NAVIGATION LINK
        // ======================================

        const selectedLink = document.querySelector(
            `.sidebar [data-page="${pageKey}"]`
        );


        // ======================================
        // ACTIVATE SELECTED LINK
        // ======================================

        selectedLink?.classList.add("active");


        // ======================================
        // INVENTORY DROPDOWN
        // ======================================

        if (inventoryPages.includes(pageKey)) {

            const inventoryButton = document.querySelector(
                '[data-dropdown="inventoryMenu"]'
            );

            const inventorySubmenu = document.getElementById(
                "inventoryMenu"
            );


            // Parent dropdown active state
            inventoryButton?.classList.add("parent-active");

            inventoryButton?.setAttribute(
                "aria-expanded",
                "true"
            );


            // Keep inventory submenu open
            inventorySubmenu?.classList.add("open");


            // Selected submenu item active state
            selectedLink?.classList.add("active");

        }


        // ======================================
        // REPORTS DROPDOWN
        // ======================================

        if (reportPages.includes(pageKey)) {

            const reportButton = document.querySelector(
                '[data-dropdown="reportMenu"]'
            );

            const reportSubmenu = document.getElementById(
                "reportMenu"
            );


            // Parent dropdown active state
            reportButton?.classList.add("parent-active");

            reportButton?.setAttribute(
                "aria-expanded",
                "true"
            );


            // Keep reports submenu open
            reportSubmenu?.classList.add("open");


            // Selected submenu item active state
            selectedLink?.classList.add("active");

        }


        // ======================================
        // CLOSE MOBILE SIDEBAR AFTER NAVIGATION
        // ======================================

        if (mobileQuery.matches) {

            closeMobileSidebar();

        }

        // ======================================
        // NOTIFY MODULES THAT A PAGE WAS SHOWN
        // (Daily Inventory reloads its MySQL data here)
        // ======================================

        document.dispatchEvent(
            new CustomEvent("admin:page-shown", {
                detail: { page: pageKey, pageId: targetId }
            })
        );

    }


    // ==========================================
    // 11. DROPDOWN PARENT CLICK
    // ==========================================

    function toggleDropdown(button) {

        if (!sidebar || !button) return;


        // ======================================
        // EXPAND COLLAPSED DESKTOP SIDEBAR
        // ======================================

        if (
            !mobileQuery.matches &&
            sidebar.classList.contains("collapsed")
        ) {

            sidebar.classList.remove("collapsed");

            document.body.classList.remove("sidebar-is-collapsed");

            mainContent?.classList.remove("sidebar-collapsed");


            const menuIcon = menuToggle?.querySelector("i");

            if (menuIcon) {
                menuIcon.className = "bx bx-chevrons-left";
            }


            menuToggle?.setAttribute("aria-expanded", "true");

            menuToggle?.setAttribute(
                "aria-label",
                "Collapse sidebar"
            );


            // Close other dropdowns
            closeAllDropdowns();


            // Reset navigation indicators
            document.querySelectorAll(
                ".navigation .nav-link"
            ).forEach(link => {

                link.classList.remove("active", "parent-active");

            });


            document.querySelectorAll(".submenu a").forEach(link => {

                link.classList.remove("active");

            });


            // Open clicked dropdown
            const submenu = document.getElementById(
                button.dataset.dropdown
            );

            if (submenu) {

                submenu.classList.add("open");

            }


            button.classList.add("active");

            button.setAttribute("aria-expanded", "true");

            return;

        }


        // ======================================
        // NORMAL EXPANDED SIDEBAR BEHAVIOR
        // ======================================

        const menuId = button.dataset.dropdown;

        const submenu = document.getElementById(menuId);

        if (!submenu) return;


        // Determine whether the dropdown should open
        const willOpen = !submenu.classList.contains("open");


        // Close all dropdowns
        closeAllDropdowns();


        // Reset navigation indicators
        document.querySelectorAll(
            ".navigation .nav-link"
        ).forEach(link => {

            link.classList.remove("active", "parent-active");

        });


        document.querySelectorAll(".submenu a").forEach(link => {

            link.classList.remove("active");

        });


        // ======================================
        // OPEN SELECTED DROPDOWN
        // ======================================

        if (willOpen) {

            submenu.classList.add("open");

            button.classList.add("active");

            button.setAttribute("aria-expanded", "true");

        } else {

            button.classList.remove("active", "parent-active");

            button.setAttribute("aria-expanded", "false");

        }

    }


    // ==========================================
    // ATTACH DROPDOWN EVENTS ONCE
    // ==========================================

    document.querySelectorAll(".dropdown-main-link").forEach(button => {

        button.addEventListener("click", event => {

            event.preventDefault();

            toggleDropdown(button);

        });

    });


    // ==========================================
    // 12. MAIN NAVIGATION LINKS
    // ==========================================

    document.querySelectorAll(
        ".navigation > .nav-link[data-page], .sidebar-bottom .nav-link[data-page]"
    ).forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const pageKey = link.dataset.page;

            showPage(pageKey);

        });

    });


    // ==========================================
    // 13. SUBMENU NAVIGATION LINKS
    // ==========================================

    document.querySelectorAll(".submenu a[data-page]").forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const pageKey = link.dataset.page;

            showPage(pageKey);

        });

    });


    // ==========================================
    // 14. DASHBOARD QUICK NAVIGATION (Event Delegation for Dynamic Buttons)
    // ==========================================

    document.addEventListener("click", event => {
        const target = event.target.closest("[data-go-page]");
        if (target) {
            event.preventDefault();
            const pageKey = target.dataset.goPage;
            showPage(pageKey);
        }
    });


    // ==========================================
    // 15. LOGOUT CONFIRM MODAL
    // ==========================================

    const logoutConfirmModal = document.getElementById("logoutConfirmModal");
    const logoutCancelBtn = document.getElementById("logoutCancelBtn");
    const logoutConfirmBtn = document.getElementById("logoutConfirmBtn");

    function openLogoutConfirmModal() {
        if (logoutConfirmModal) {
            logoutConfirmModal.classList.remove("hidden");
        }
    }

    function closeLogoutConfirmModal() {
        if (logoutConfirmModal) {
            logoutConfirmModal.classList.add("hidden");
        }
    }

    logoutLink?.addEventListener("click", event => {
        event.preventDefault();
        openLogoutConfirmModal();
    });

    if (logoutCancelBtn) {
        logoutCancelBtn.addEventListener("click", closeLogoutConfirmModal);
    }

    if (logoutConfirmBtn) {
        logoutConfirmBtn.addEventListener("click", () => {
            // Call backend logout API, clear client state, then redirect
            if (window.api && typeof window.api.logout === 'function') {
                window.api.logout().then(() => {
                    sessionStorage.clear();
                    localStorage.clear();
                    window.location.href = "login.html";
                }).catch(() => {
                    sessionStorage.clear();
                    localStorage.clear();
                    window.location.href = "login.html";
                });
            } else {
                sessionStorage.clear();
                localStorage.clear();
                window.location.href = "login.html";
            }
        });
    }

    if (logoutConfirmModal) {
        logoutConfirmModal.addEventListener("click", event => {
            if (event.target === logoutConfirmModal) {
                closeLogoutConfirmModal();
            }
        });
    }
    


    // ==========================================
    // DASHBOARD CHARTS
    // ==========================================

    // Initial render of charts when dashboard loads
    const dashboard = window.adminAPI?.getState().dashboard;
    if (dashboard) {
        const salesChartCanvas = document.getElementById('salesChart');
        if (salesChartCanvas && window.Chart) {
            renderSalesByDayChart(salesChartCanvas, dashboard.sales_by_day || []);
        }

        const usageChartCanvas = document.getElementById('usageChart');
        if (usageChartCanvas && window.Chart) {
            renderTodayItemUsageChart(usageChartCanvas, dashboard.today_item_usage || []);
        }

        const stockChartCanvas = document.getElementById('stockChart');
        if (stockChartCanvas && window.Chart) {
            renderStockDoughnutChart(stockChartCanvas, dashboard.summary || {});
        }
    }

});


// ==========================================
// KITCHEN INVENTORY SYSTEM
// ==========================================

const addItemModal = document.getElementById("addItemModal");
const openAddItemModalBtn = document.getElementById("openAddItemModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const addItemForm = document.getElementById("addItemForm");

const inventoryTableBody = document.getElementById("inventoryTableBody");
const totalItemCount = document.getElementById("totalItemCount");

const inventorySearch = document.getElementById("inventorySearch");
const inventoryDateDisplay = document.getElementById("inventoryDateDisplay");

const modalTitle = document.getElementById("modalTitle");
const submitItemBtn = document.getElementById("submitItemBtn");

let editingItemId = null;
let activeCategory = "All";

// ==========================================
// DEFAULT DATE
// ==========================================

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

inventoryDateDisplay.value = getToday();
document.getElementById("itemDate").value = getToday();

// ==========================================
// INVENTORY DATA - Use API data from adminAPI
// ==========================================

function getKitchenItems() {
    return window.adminAPI?.getState().kitchenItems || [];
}

function calculateEndingInventory(item) {
    const beginning = Number(item.beginning) || 0;
    const transferIn = Number(item.transferIn) || 0;
    const transferOut = Number(item.transferOut) || 0;
    const rejects = Number(item.rejects) || 0;
    const usage = Number(item.usage) || 0;

    return beginning + transferIn - transferOut - rejects - usage;
}

function getDifference(item) {
    const value = Number(item.difference);
    return Number.isFinite(value) ? value : 0;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function renderInventory() {
    const inventoryItems = getKitchenItems();
    inventoryTableBody.innerHTML = "";
    const searchValue = inventorySearch.value.toLowerCase().trim();
    const selectedDate = inventoryDateDisplay.value;

    const filteredItems = inventoryItems.filter(item => {
        const matchesSearch = String(item.name || "").toLowerCase().includes(searchValue);
        // activeCategory can be "All" or a sub-category name like "Rice Meals"
        const matchesCategory = activeCategory === "All" ||
                                activeCategory === "Kitchen" ||
                                item.subCategory === activeCategory;
        const matchesDate = !selectedDate || item.date === selectedDate;
        return matchesSearch && matchesCategory && matchesDate;
    });

    const fraginventoryTableBody = document.createDocumentFragment();
    filteredItems.forEach(item => {
        const row = document.createElement("tr");
        const ending = calculateEndingInventory(item);
        const difference = getDifference(item);

        row.innerHTML = `
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.umo || '-')}</td>
            <td>${Number(item.beginning) || 0}</td>
            <td>${Number(item.transferIn) || 0}</td>
            <td>${Number(item.transferOut) || 0}</td>
            <td>${Number(item.rejects) || 0}</td>
            <td>${Number(item.minimum) || 0}</td>
            <td>${ending}</td>
            <td>${difference}</td>

            <td class="actions-cell">
                <button type="button" class="three-dots-btn" aria-label="Actions">
                    <i class='bx bx-dots-horizontal-rounded'></i>
                </button>
                <div class="action-dropdown-menu">
                    <button type="button" class="action-edit-btn" data-id="${item.id}">
                        <i class='bx bx-pencil'></i> Edit
                    </button>
                    <button type="button" class="action-delete-btn" data-id="${item.id}">
                        <i class='bx bx-trash'></i> Delete
                    </button>
                </div>
            </td>
        `;
        fraginventoryTableBody.appendChild(row);
    });
    inventoryTableBody.appendChild(fraginventoryTableBody); // single DOM insertion (batched rendering)

    totalItemCount.textContent = filteredItems.length;
}

openAddItemModalBtn.addEventListener("click", () => {
    editingItemId = null;
    addItemForm.reset();
    modalTitle.textContent = "Add Item";
    submitItemBtn.textContent = "Add";
    document.getElementById("beginningInv").value = 0;
    document.getElementById("minStockLevel").value = 0;
    document.getElementById("itemDate").value = getToday();
    addItemModal.classList.add("show");
});

function closeModal() {
    document.getElementById("itemDate").blur();
    addItemModal.classList.remove("show");
    addItemForm.reset();
    editingItemId = null;
    modalTitle.textContent = "Add Item";
    submitItemBtn.textContent = "Add";
}

closeModalBtn.addEventListener("click", closeModal);
addItemModal.addEventListener("click", e => {
    if (e.target === addItemModal) closeModal();
});

addItemForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const itemData = {
        name: document.getElementById("itemName").value.trim(),
        category: document.getElementById("itemCategory").value,
        umo: document.getElementById("umoSelect").value,
        beginning: Number(document.getElementById("beginningInv").value) || 0,
        minimum: Number(document.getElementById("minStockLevel").value) || 0,
        date: document.getElementById("itemDate").value
    };

    document.getElementById("itemDate").blur();

    if (!itemData.name || !itemData.date) {
        alert("Please complete all required fields.");
        return;
    }

    // Map category to inventory_category_id
    const categoryMap = {
        'Burgers & Sandwiches': 3,
        'Rice Meals': 3,
        'Pasta': 3,
        'Appetizers': 3,
        'Soup & Salad': 3,
        'Kitchen': 3
    };
    const categoryId = categoryMap[itemData.category] || 3;

    let success = false;
    if (editingItemId) {
        success = await window.adminAPI.updateInventoryItem(editingItemId, {
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    } else {
        success = await window.adminAPI.createInventoryItem({
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    }

    if (success) {
        renderInventory();
        closeModal();
        showToast(editingItemId ? 'Item updated' : 'Item added');
    } else {
        showToast('Failed to save item');
    }
});

inventoryTableBody.addEventListener("click", async (e) => {
    const editButton = e.target.closest(".action-edit-btn");
    const deleteButton = e.target.closest(".action-delete-btn");

    if (editButton) {
        const id = Number(editButton.dataset.id);
        const items = getKitchenItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        editingItemId = item.id;
        document.getElementById("itemName").value = item.name || "";
        document.getElementById("itemCategory").value = item.category || "Burgers & Sandwiches";
        document.getElementById("umoSelect").value = item.umo || "-";
        document.getElementById("beginningInv").value = Number(item.beginning) || 0;
        document.getElementById("minStockLevel").value = Number(item.minimum) || 0;
        document.getElementById("itemDate").value = item.date || getToday();

        modalTitle.textContent = "Edit Item";
        submitItemBtn.textContent = "Save Changes";
        addItemModal.classList.add("show");
        return;
    }

    if (deleteButton) {
        const id = Number(deleteButton.dataset.id);
        const items = getKitchenItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        // Open styled delete modal
        const deleteItemModal = document.getElementById('deleteItemModal');
        const deleteItemModalTitle = document.getElementById('deleteItemModalTitle');
        const cancelDeleteItemBtn = document.getElementById('cancelDeleteItemBtn');
        const confirmDeleteItemBtn = document.getElementById('confirmDeleteItemBtn');

        if (deleteItemModalTitle) {
            deleteItemModalTitle.textContent = `Are you sure?`;
        }
        if (deleteItemModal) {
            deleteItemModal.classList.add('show');
        }

        // Store the item ID for confirmation
        deleteItemModal.dataset.pendingDeleteId = id;

        // Handle cancel
        const handleCancel = () => {
            if (deleteItemModal) {
                deleteItemModal.classList.remove('show');
                delete deleteItemModal.dataset.pendingDeleteId;
            }
            cancelDeleteItemBtn?.removeEventListener('click', handleCancel);
            confirmDeleteItemBtn?.removeEventListener('click', handleConfirm);
            deleteItemModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle confirm
        const handleConfirm = async () => {
            const pendingId = Number(deleteItemModal.dataset.pendingDeleteId);
            if (pendingId) {
                const success = await window.adminAPI.deleteInventoryItem(pendingId, 3);
                if (success) {
                    renderInventory();
                    showToast('Item deleted');
                } else {
                    showToast('Failed to delete item');
                }
            }
            if (deleteItemModal) {
                deleteItemModal.classList.remove('show');
                delete deleteItemModal.dataset.pendingDeleteId;
            }
            cancelDeleteItemBtn?.removeEventListener('click', handleCancel);
            confirmDeleteItemBtn?.removeEventListener('click', handleConfirm);
            deleteItemModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle overlay click
        const handleOverlayClick = (e) => {
            if (e.target === deleteItemModal) {
                handleCancel();
            }
        };

        if (cancelDeleteItemBtn) {
            cancelDeleteItemBtn.addEventListener('click', handleCancel);
        }
        if (confirmDeleteItemBtn) {
            confirmDeleteItemBtn.addEventListener('click', handleConfirm);
        }
        if (deleteItemModal) {
            deleteItemModal.addEventListener('click', handleOverlayClick);
        }
    }
});

inventorySearch.addEventListener("input", renderInventory);

document.querySelectorAll(".category-pills .pill-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".category-pills .pill-btn").forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");
        activeCategory = button.dataset.category;
        renderInventory();
    });
});

inventoryDateDisplay.addEventListener("change", renderInventory);
renderInventory();


// ==========================================
// BEVERAGE INVENTORY SYSTEM
// ==========================================

const beverageModal = document.getElementById("addBeverageModal");
const openBeverageModalBtn = document.getElementById("openAddBeverageModalBtn");
const closeBeverageModalBtn = document.getElementById("closeAddBeverageModalBtn");
const beverageForm = document.getElementById("addBeverageForm");
const beverageTableBody = document.getElementById("beverageTableBody");
const beverageTotalItemCount = document.getElementById("beverageTotalItemCount");
const beverageSearch = document.getElementById("beverageSearch");
const beverageDateDisplay = document.getElementById("beverageDateDisplay");
const beverageModalTitle = document.getElementById("beverageModalTitle");
const submitBeverageItemBtn = document.getElementById("submitBeverageItemBtn");

let editingBeverageId = null;
let activeBeverageCategory = "All";

beverageDateDisplay.value = getToday();
document.getElementById("beverageItemDate").value = getToday();

function getBeverageItems() {
    return window.adminAPI?.getState().beverageItems || [];
}

function calculateBeverageEnding(item) {
    const beginning = Number(item.beginning) || 0;
    const transferIn = Number(item.transferIn) || 0;
    const transferOut = Number(item.transferOut) || 0;
    const rejects = Number(item.rejects) || 0;
    const usage = Number(item.usage) || 0;
    return beginning + transferIn - transferOut - rejects - usage;
}

function getBeverageDifference(item) {
    const value = Number(item.difference);
    return Number.isFinite(value) ? value : 0;
}

function renderBeverageInventory() {
    const beverageItems = getBeverageItems();
    beverageTableBody.innerHTML = "";
    const searchValue = beverageSearch.value.toLowerCase().trim();
    const selectedDate = beverageDateDisplay.value;

    const filteredItems = beverageItems.filter(item => {
        const matchesSearch = String(item.name || "").toLowerCase().includes(searchValue);
        // activeBeverageCategory can be "All" or a sub-category name like "Coffee Based"
        const matchesCategory = activeBeverageCategory === "All" ||
                                activeBeverageCategory === "Beverage" ||
                                item.subCategory === activeBeverageCategory;
        const matchesDate = !selectedDate || item.date === selectedDate;
        return matchesSearch && matchesCategory && matchesDate;
    });

    const fragbeverageTableBody = document.createDocumentFragment();
    filteredItems.forEach(item => {
        const row = document.createElement("tr");
        const ending = calculateBeverageEnding(item);
        const difference = getBeverageDifference(item);

        row.innerHTML = `
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.umo || '-')}</td>
            <td>${Number(item.beginning) || 0}</td>
            <td>${Number(item.transferIn) || 0}</td>
            <td>${Number(item.transferOut) || 0}</td>
            <td>${Number(item.rejects) || 0}</td>
            <td>${Number(item.minimum) || 0}</td>
            <td>${ending}</td>
            <td>${difference}</td>
            <td class="actions-cell">
                <button type="button" class="three-dots-btn" aria-label="Actions">
                    <i class='bx bx-dots-horizontal-rounded'></i>
                </button>
                <div class="action-dropdown-menu">
                    <button type="button" class="action-edit-btn" data-id="${item.id}">
                        <i class='bx bx-pencil'></i> Edit
                    </button>
                    <button type="button" class="action-delete-btn" data-id="${item.id}">
                        <i class='bx bx-trash'></i> Delete
                    </button>
                </div>
            </td>
        `;
        fragbeverageTableBody.appendChild(row);
    });
    beverageTableBody.appendChild(fragbeverageTableBody); // single DOM insertion (batched rendering)

    beverageTotalItemCount.textContent = filteredItems.length;
}

openBeverageModalBtn.addEventListener("click", () => {
    editingBeverageId = null;
    beverageForm.reset();
    beverageModalTitle.textContent = "Add Item";
    submitBeverageItemBtn.textContent = "Add";
    document.getElementById("beverageBeginningInv").value = 0;
    document.getElementById("beverageMinStockLevel").value = 0;
    document.getElementById("beverageItemDate").value = getToday();
    beverageModal.classList.add("show");
});

function closeBeverageModal() {
    document.getElementById("beverageItemDate").blur();
    beverageModal.classList.remove("show");
    beverageForm.reset();
    editingBeverageId = null;
    beverageModalTitle.textContent = "Add Item";
    submitBeverageItemBtn.textContent = "Add";
}

closeBeverageModalBtn.addEventListener("click", closeBeverageModal);
beverageModal.addEventListener("click", e => {
    if (e.target === beverageModal) closeBeverageModal();
});

beverageForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const itemData = {
        name: document.getElementById("beverageItemName").value.trim(),
        category: document.getElementById("beverageItemCategory").value,
        umo: document.getElementById("beverageUmoSelect").value,
        beginning: Number(document.getElementById("beverageBeginningInv").value) || 0,
        minimum: Number(document.getElementById("beverageMinStockLevel").value) || 0,
        date: document.getElementById("beverageItemDate").value
    };

    document.getElementById("beverageItemDate").blur();

    if (!itemData.name || !itemData.date) {
        alert("Please complete all required fields.");
        return;
    }

    // Map category to inventory_category_id
    const categoryMap = {
        'Coffee Based': 2,
        'Non-Coffee Based': 2,
        'Others': 2,
        'Beverage': 2
    };
    const categoryId = categoryMap[itemData.category] || 2;

    let success = false;
    if (editingBeverageId) {
        success = await window.adminAPI.updateInventoryItem(editingBeverageId, {
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    } else {
        success = await window.adminAPI.createInventoryItem({
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    }

    if (success) {
        renderBeverageInventory();
        closeBeverageModal();
        showToast(editingBeverageId ? 'Item updated' : 'Item added');
    } else {
        showToast('Failed to save item');
    }
});

beverageTableBody.addEventListener("click", async (e) => {
    const editButton = e.target.closest(".action-edit-btn");
    const deleteButton = e.target.closest(".action-delete-btn");

    if (editButton) {
        const id = Number(editButton.dataset.id);
        const items = getBeverageItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        editingBeverageId = item.id;
        document.getElementById("beverageItemName").value = item.name || "";
        document.getElementById("beverageItemCategory").value = item.category || "Coffee Based";
        document.getElementById("beverageUmoSelect").value = item.umo || "-";
        document.getElementById("beverageBeginningInv").value = Number(item.beginning) || 0;
        document.getElementById("beverageMinStockLevel").value = Number(item.minimum) || 0;
        document.getElementById("beverageItemDate").value = item.date || getToday();

        beverageModalTitle.textContent = "Edit Item";
        submitBeverageItemBtn.textContent = "Save Changes";
        beverageModal.classList.add("show");
        return;
    }

    if (deleteButton) {
        const id = Number(deleteButton.dataset.id);
        const items = getBeverageItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        // Open styled delete modal
        const deleteBeverageModal = document.getElementById('deleteBeverageModal');
        const deleteBeverageModalTitle = document.getElementById('deleteBeverageModalTitle');
        const cancelDeleteBeverageBtn = document.getElementById('cancelDeleteBeverageBtn');
        const confirmDeleteBeverageBtn = document.getElementById('confirmDeleteBeverageBtn');

        if (deleteBeverageModalTitle) {
            deleteBeverageModalTitle.textContent = `Are you sure?`;
        }
        if (deleteBeverageModal) {
            deleteBeverageModal.classList.add('show');
        }

        // Store the item ID for confirmation
        deleteBeverageModal.dataset.pendingDeleteId = id;

        // Handle cancel
        const handleCancel = () => {
            if (deleteBeverageModal) {
                deleteBeverageModal.classList.remove('show');
                delete deleteBeverageModal.dataset.pendingDeleteId;
            }
            cancelDeleteBeverageBtn?.removeEventListener('click', handleCancel);
            confirmDeleteBeverageBtn?.removeEventListener('click', handleConfirm);
            deleteBeverageModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle confirm
        const handleConfirm = async () => {
            const pendingId = Number(deleteBeverageModal.dataset.pendingDeleteId);
            if (pendingId) {
                const success = await window.adminAPI.deleteInventoryItem(pendingId, 2);
                if (success) {
                    renderBeverageInventory();
                    showToast('Item deleted');
                } else {
                    showToast('Failed to delete item');
                }
            }
            if (deleteBeverageModal) {
                deleteBeverageModal.classList.remove('show');
                delete deleteBeverageModal.dataset.pendingDeleteId;
            }
            cancelDeleteBeverageBtn?.removeEventListener('click', handleCancel);
            confirmDeleteBeverageBtn?.removeEventListener('click', handleConfirm);
            deleteBeverageModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle overlay click
        const handleOverlayClick = (e) => {
            if (e.target === deleteBeverageModal) {
                handleCancel();
            }
        };

        if (cancelDeleteBeverageBtn) {
            cancelDeleteBeverageBtn.addEventListener('click', handleCancel);
        }
        if (confirmDeleteBeverageBtn) {
            confirmDeleteBeverageBtn.addEventListener('click', handleConfirm);
        }
        if (deleteBeverageModal) {
            deleteBeverageModal.addEventListener('click', handleOverlayClick);
        }
    }
});

beverageSearch.addEventListener("input", renderBeverageInventory);

document.querySelectorAll("#beveragePage .category-pills .pill-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll("#beveragePage .category-pills .pill-btn").forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");
        activeBeverageCategory = button.dataset.category;
        renderBeverageInventory();
    });
});

beverageDateDisplay.addEventListener("change", renderBeverageInventory);
renderBeverageInventory();


// ==========================================
// CAKE & PASTRY INVENTORY SYSTEM
// ==========================================

const cakeModal = document.getElementById("addCakeModal");
const openCakeModalBtn = document.getElementById("openAddCakeModalBtn");
const closeCakeModalBtn = document.getElementById("closeAddCakeModalBtn");
const cakeForm = document.getElementById("addCakeForm");
const cakeTableBody = document.getElementById("cakeTableBody");
const cakeTotalItemCount = document.getElementById("cakeTotalItemCount");
const cakeSearch = document.getElementById("cakeSearch");
const cakeDateDisplay = document.getElementById("cakeDateDisplay");
const cakeModalTitle = document.getElementById("cakeModalTitle");
const submitCakeItemBtn = document.getElementById("submitCakeItemBtn");

let editingCakeId = null;
let activeCakeCategory = "All";

cakeDateDisplay.value = getToday();
document.getElementById("cakeItemDate").value = getToday();

function getCakeItems() {
    return window.adminAPI?.getState().cakeItems || [];
}

function calculateCakeEnding(item) {
    const beginning = Number(item.beginning) || 0;
    const transferIn = Number(item.transferIn) || 0;
    const transferOut = Number(item.transferOut) || 0;
    const rejects = Number(item.rejects) || 0;
    const usage = Number(item.usage) || 0;
    return beginning + transferIn - transferOut - rejects - usage;
}

function getCakeDifference(item) {
    const value = Number(item.difference);
    return Number.isFinite(value) ? value : 0;
}

function renderCakeInventory() {
    const cakeItems = getCakeItems();
    cakeTableBody.innerHTML = "";
    const searchValue = cakeSearch.value.toLowerCase().trim();
    const selectedDate = cakeDateDisplay.value;

    const filteredItems = cakeItems.filter(item => {
        const matchesSearch = String(item.name || "").toLowerCase().includes(searchValue);
        // activeCakeCategory can be "All" or a sub-category name like "Cakes"
        const matchesCategory = activeCakeCategory === "All" ||
                                activeCakeCategory === "Cake & Pastry" ||
                                item.subCategory === activeCakeCategory;
        const matchesDate = !selectedDate || item.date === selectedDate;
        return matchesSearch && matchesCategory && matchesDate;
    });

    const fragcakeTableBody = document.createDocumentFragment();
    filteredItems.forEach(item => {
        const row = document.createElement("tr");
        const ending = calculateCakeEnding(item);
        const difference = getCakeDifference(item);

        row.innerHTML = `
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.umo || '-')}</td>
            <td>${Number(item.beginning) || 0}</td>
            <td>${Number(item.transferIn) || 0}</td>
            <td>${Number(item.transferOut) || 0}</td>
            <td>${Number(item.rejects) || 0}</td>
            <td>${Number(item.minimum) || 0}</td>
            <td>${ending}</td>
            <td>${difference}</td>
            <td class="actions-cell">
                <button type="button" class="three-dots-btn" aria-label="Actions">
                    <i class='bx bx-dots-horizontal-rounded'></i>
                </button>
                <div class="action-dropdown-menu">
                    <button type="button" class="action-edit-btn" data-id="${item.id}">
                        <i class='bx bx-pencil'></i> Edit
                    </button>
                    <button type="button" class="action-delete-btn" data-id="${item.id}">
                        <i class='bx bx-trash'></i> Delete
                    </button>
                </div>
            </td>
        `;
        fragcakeTableBody.appendChild(row);
    });
    cakeTableBody.appendChild(fragcakeTableBody); // single DOM insertion (batched rendering)

    cakeTotalItemCount.textContent = filteredItems.length;
}

openCakeModalBtn.addEventListener("click", () => {
    editingCakeId = null;
    cakeForm.reset();
    cakeModalTitle.textContent = "Add Item";
    submitCakeItemBtn.textContent = "Add";
    document.getElementById("cakeBeginningInv").value = 0;
    document.getElementById("cakeMinStockLevel").value = 0;
    document.getElementById("cakeItemDate").value = getToday();
    cakeModal.classList.add("show");
});

function closeCakeModal() {
    document.getElementById("cakeItemDate").blur();
    cakeModal.classList.remove("show");
    cakeForm.reset();
    editingCakeId = null;
    cakeModalTitle.textContent = "Add Item";
    submitCakeItemBtn.textContent = "Add";
}

closeCakeModalBtn.addEventListener("click", closeCakeModal);
cakeModal.addEventListener("click", e => {
    if (e.target === cakeModal) closeCakeModal();
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && cakeModal.classList.contains("show")) closeCakeModal();
});

cakeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const itemData = {
        name: document.getElementById("cakeItemName").value.trim(),
        category: document.getElementById("cakeItemCategory").value,
        umo: document.getElementById("cakeUmoSelect").value,
        beginning: Number(document.getElementById("cakeBeginningInv").value) || 0,
        minimum: Number(document.getElementById("cakeMinStockLevel").value) || 0,
        date: document.getElementById("cakeItemDate").value
    };

    document.getElementById("cakeItemDate").blur();

    if (!itemData.name || !itemData.date) {
        alert("Please complete all required fields.");
        return;
    }

    // Map category to inventory_category_id
    const categoryMap = {
        'Cakes': 1,
        'Pastries': 1,
        'Breads': 1,
        'Cake & Pastry': 1
    };
    const categoryId = categoryMap[itemData.category] || 1;

    let success = false;
    if (editingCakeId) {
        success = await window.adminAPI.updateInventoryItem(editingCakeId, {
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    } else {
        success = await window.adminAPI.createInventoryItem({
            name: itemData.name,
            categoryId,
            umo: itemData.umo,
            beginning: itemData.beginning,
            minimum: itemData.minimum
        });
    }

    if (success) {
        renderCakeInventory();
        closeCakeModal();
        showToast(editingCakeId ? 'Item updated' : 'Item added');
    } else {
        showToast('Failed to save item');
    }
});

cakeTableBody.addEventListener("click", async (e) => {
    const editButton = e.target.closest(".action-edit-btn");
    const deleteButton = e.target.closest(".action-delete-btn");

    if (editButton) {
        const id = Number(editButton.dataset.id);
        const items = getCakeItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        editingCakeId = item.id;
        document.getElementById("cakeItemName").value = item.name || "";
        document.getElementById("cakeItemCategory").value = item.category || "Cakes";
        document.getElementById("cakeUmoSelect").value = item.umo || "-";
        document.getElementById("cakeBeginningInv").value = Number(item.beginning) || 0;
        document.getElementById("cakeMinStockLevel").value = Number(item.minimum) || 0;
        document.getElementById("cakeItemDate").value = item.date || getToday();

        cakeModalTitle.textContent = "Edit Item";
        submitCakeItemBtn.textContent = "Save Changes";
        cakeModal.classList.add("show");
        return;
    }

    if (deleteButton) {
        const id = Number(deleteButton.dataset.id);
        const items = getCakeItems();
        const item = items.find(item => Number(item.id) === id);
        if (!item) return;

        // Open styled delete modal
        const deleteCakeModal = document.getElementById('deleteCakeModal');
        const deleteCakeModalTitle = document.getElementById('deleteCakeModalTitle');
        const cancelDeleteCakeBtn = document.getElementById('cancelDeleteCakeBtn');
        const confirmDeleteCakeBtn = document.getElementById('confirmDeleteCakeBtn');

        if (deleteCakeModalTitle) {
            deleteCakeModalTitle.textContent = `Are you sure?`;
        }
        if (deleteCakeModal) {
            deleteCakeModal.classList.add('show');
        }

        // Store the item ID for confirmation
        deleteCakeModal.dataset.pendingDeleteId = id;

        // Handle cancel
        const handleCancel = () => {
            if (deleteCakeModal) {
                deleteCakeModal.classList.remove('show');
                delete deleteCakeModal.dataset.pendingDeleteId;
            }
            cancelDeleteCakeBtn?.removeEventListener('click', handleCancel);
            confirmDeleteCakeBtn?.removeEventListener('click', handleConfirm);
            deleteCakeModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle confirm
        const handleConfirm = async () => {
            const pendingId = Number(deleteCakeModal.dataset.pendingDeleteId);
            if (pendingId) {
                const success = await window.adminAPI.deleteInventoryItem(pendingId, 1);
                if (success) {
                    renderCakeInventory();
                    showToast('Item deleted');
                } else {
                    showToast('Failed to delete item');
                }
            }
            if (deleteCakeModal) {
                deleteCakeModal.classList.remove('show');
                delete deleteCakeModal.dataset.pendingDeleteId;
            }
            cancelDeleteCakeBtn?.removeEventListener('click', handleCancel);
            confirmDeleteCakeBtn?.removeEventListener('click', handleConfirm);
            deleteCakeModal?.removeEventListener('click', handleOverlayClick);
        };

        // Handle overlay click
        const handleOverlayClick = (e) => {
            if (e.target === deleteCakeModal) {
                handleCancel();
            }
        };

        if (cancelDeleteCakeBtn) {
            cancelDeleteCakeBtn.addEventListener('click', handleCancel);
        }
        if (confirmDeleteCakeBtn) {
            confirmDeleteCakeBtn.addEventListener('click', handleConfirm);
        }
        if (deleteCakeModal) {
            deleteCakeModal.addEventListener('click', handleOverlayClick);
        }
    }
});

cakeSearch.addEventListener("input", renderCakeInventory);

document.querySelectorAll("#cakePastryPage .category-pills .pill-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll("#cakePastryPage .category-pills .pill-btn").forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");
        activeCakeCategory = button.dataset.category;
        renderCakeInventory();
    });
});

cakeDateDisplay.addEventListener("change", renderCakeInventory);
renderCakeInventory();

// Exports for cross-module refresh (admin-api.js delete flows)
window.renderInventory = renderInventory;
window.renderBeverageInventory = renderBeverageInventory;
window.renderCakeInventory = renderCakeInventory;


// ==========================================
// WASTE LOG MODULE
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    let wasteRecords = [];
    let wasteUsers = [];
    let wasteInventoryItems = [];

    let currentCategoryFilter = 'All';
    let currentSearchQuery = '';
    let activeViewMode = 'all';
    let activeFilterValue = {};

    const tableBody = document.getElementById('wasteTableBody');
    const totalTodayEl = document.getElementById('totalWasteToday');
    const totalYesterdayEl = document.getElementById('wasteYesterday');
    const totalMonthEl = document.getElementById('wasteThisMonth');
    const totalCostEl = document.getElementById('totalWasteCost');

    const defaultTopSection = document.getElementById('wasteDefaultTopSection');
    const historyTopSection = document.getElementById('wasteHistoryTopSection');
    const historyViewTitleBadge = document.getElementById('historyViewTitleBadge');

    const addModal = document.getElementById('addWasteModal');
    const historyModal = document.getElementById('wasteHistoryModal');
    const wasteExportChoiceModal = document.getElementById('wasteExportChoiceModal');
    const addForm = document.getElementById('addWasteForm');
    const dropdownMenu = document.getElementById('wasteDropdownMenu');

    let selectedRecordId = null;

    async function initWasteModule() {
        await Promise.all([
            loadWasteRecords(),
            loadWasteDropdowns()
        ]);
        renderWasteTable();
        updateSummaryCards();
        setupEventListeners();
    }

    async function loadWasteRecords() {
        try {
            if (window.adminAPI && window.adminAPI.loadWasteRecords) {
                await window.adminAPI.loadWasteRecords();
                wasteRecords = window.adminAPI.getState().wasteRecords || [];
            }
        } catch (error) {
            console.error('Failed to load waste records:', error);
        }
    }

    async function loadWasteDropdowns() {
        try {
            if (window.adminAPI && window.adminAPI.loadWasteUsers) {
                wasteUsers = await window.adminAPI.loadWasteUsers();
            }
            if (window.adminAPI && window.adminAPI.loadWasteInventoryItems) {
                wasteInventoryItems = await window.adminAPI.loadWasteInventoryItems();
            }
            populateWasteDropdowns();
        } catch (error) {
            console.error('Failed to load waste dropdowns:', error);
        }
    }

    function populateWasteDropdowns() {
        const itemSelect = document.getElementById('wasteItemName');

        if (itemSelect) {
            itemSelect.innerHTML = '<option value="">Select Item</option>';
            wasteInventoryItems.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item.id;
                opt.textContent = item.name;
                itemSelect.appendChild(opt);
            });
        }
        // recordedBy is auto-assigned from session on backend - no dropdown needed
    }

    async function saveRecords() {
        renderWasteTable();
        updateSummaryCards();
    }

    function updateSummaryCards() {
        const todayStr = new Date().toISOString().split('T')[0];
        const currentMonthNum = new Date().getMonth();
        const currentYearNum = new Date().getFullYear();

        let countToday = 0;
        let countYesterday = 0;
        let countMonth = 0;
        let totalCost = 0;

        const yestDate = new Date();
        yestDate.setDate(yestDate.getDate() - 1);
        const yestStr = yestDate.toISOString().split('T')[0];

        wasteRecords.forEach(r => {
            totalCost += (Number(r.qty) * Number(r.cost || 0));
            if (r.date === todayStr) countToday += Number(r.qty);
            if (r.date === yestStr) countYesterday += Number(r.qty);

            const rDate = new Date(r.date + 'T00:00:00');
            if (rDate.getMonth() === currentMonthNum && rDate.getFullYear() === currentYearNum) {
                countMonth += Number(r.qty);
            }
        });

        if (totalTodayEl) totalTodayEl.textContent = countToday;
        if (totalYesterdayEl) totalYesterdayEl.textContent = countYesterday;
        if (totalMonthEl) totalMonthEl.textContent = countMonth;
        if (totalCostEl) totalCostEl.textContent = `\u20B1${totalCost.toLocaleString()}`;
    }

    function renderWasteTable() {
        if (!tableBody) return;
        tableBody.innerHTML = '';
        let filtered = getFilteredWasteRecords();

        if (filtered.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: #7f8c8d; padding: 24px;">No waste records found.</td></tr>`;
            return;
        }

        if (activeViewMode === 'yearly') {
            const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const grouped = {};
            filtered.forEach(r => {
                const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                if (!grouped[mIndex]) grouped[mIndex] = [];
                grouped[mIndex].push(r);
            });

            Object.keys(grouped).sort((a,b) => a - b).forEach(mIndex => {
                const groupRow = document.createElement('tr');
                groupRow.className = 'section-group-row';
                groupRow.innerHTML = `<td colspan="8">${monthsMap[mIndex]}</td>`;
                tableBody.appendChild(groupRow);

                grouped[mIndex].forEach(r => appendRow(r));
            });
        } else {
            filtered.forEach(r => appendRow(r));
        }
    }

    function getFilteredWasteRecords() {
        return wasteRecords.filter(r => {
            if (currentCategoryFilter !== 'All' && r.category !== currentCategoryFilter) return false;
            if (currentSearchQuery && !r.name.toLowerCase().includes(currentSearchQuery.toLowerCase()) && !r.reason.toLowerCase().includes(currentSearchQuery.toLowerCase())) return false;
            
            if (activeViewMode === 'daily') {
                if (r.date !== activeFilterValue.date) return false;
            } else if (activeViewMode === 'monthly') {
                const d = new Date(r.date + 'T00:00:00');
                if (d.getMonth() !== Number(activeFilterValue.month) || d.getFullYear() !== Number(activeFilterValue.year)) return false;
            } else if (activeViewMode === 'yearly') {
                const d = new Date(r.date + 'T00:00:00');
                if (d.getFullYear() !== Number(activeFilterValue.year)) return false;
            }
            return true;
        });
    }

    function appendRow(r) {
        const tr = document.createElement('tr');
        const formattedDate = formatDateDisplay(r.date);
        tr.innerHTML = `
            <td>${formattedDate}</td>
            <td>${escapeHTML(r.name)}</td>
            <td>${escapeHTML(r.category)}</td>
            <td>${r.qty}</td>
            <td>${escapeHTML(r.reason)}</td>
            <td>${r.cost}</td>
            <td>${escapeHTML(r.recordedBy)}</td>
            <td>
                <button class="action-dots-btn" data-id="${r.id}">
                    <i class='bx bx-dots-horizontal-rounded'></i>
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    }

    function formatDateDisplay(dateStr) {
        if (!dateStr) return '';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', options);
    }

    function formatFullDateDisplay(dateStr) {
        if (!dateStr) return '';
        const options = { month: 'long', day: 'numeric', year: 'numeric' };
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', options);
    }

    function setupEventListeners() {
        document.querySelectorAll('.filter-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                currentCategoryFilter = e.target.getAttribute('data-category');
                renderWasteTable();
            });
        });

        const wasteSearchInput = document.getElementById('wasteSearchInput');
        if (wasteSearchInput) {
            wasteSearchInput.addEventListener('input', (e) => {
                currentSearchQuery = e.target.value.trim();
                renderWasteTable();
            });
        }

        const openAddWasteModalBtn = document.getElementById('openAddWasteModalBtn');
        if (openAddWasteModalBtn) {
            openAddWasteModalBtn.addEventListener('click', () => {
                document.getElementById('addWasteModalTitle').textContent = 'Add Waste';
                const submitBtn = document.querySelector('#addWasteForm button[type="submit"]');
                if (submitBtn) submitBtn.textContent = 'Add';

                document.getElementById('editWasteId').value = '';
                document.getElementById('addWasteForm').reset();
                // Reset dropdowns to first option
                const itemSelect = document.getElementById('wasteItemName');
                if (itemSelect) itemSelect.selectedIndex = 0;
                // recordedBy is auto-assigned from session on backend
                addModal.classList.remove('hidden');
            });
        }

        const closeAddWasteModal = document.getElementById('closeAddWasteModal');
        if (closeAddWasteModal) closeAddWasteModal.addEventListener('click', () => addModal.classList.add('hidden'));

        const openWasteHistoryModalBtn = document.getElementById('openWasteHistoryModalBtn');
        if (openWasteHistoryModalBtn) {
            openWasteHistoryModalBtn.addEventListener('click', () => {
                const historyTypeSelect = document.getElementById('historyTypeSelect');
                if (historyTypeSelect) historyTypeSelect.value = 'daily';
                
                // ILAGAY ITO: Siguraduhing Date lang ang kita pag bukas pa lang
                document.getElementById('filterGroupDate').style.display = 'block';
                document.getElementById('filterGroupMonth').style.display = 'none';
                document.getElementById('filterGroupYear').style.display = 'none';
                
                historyModal.classList.remove('hidden');
            });
        }
        
        const closeWasteHistoryModal = document.getElementById('closeWasteHistoryModal');
        if (closeWasteHistoryModal) {
            closeWasteHistoryModal.onclick = () => {
                if (historyModal) historyModal.classList.add('hidden');
            };
        }

        const historyTypeSelect = document.getElementById('historyTypeSelect');
        if (historyTypeSelect) {
            historyTypeSelect.addEventListener('change', (e) => {
                const val = e.target.value;
                const dateGroup = document.getElementById('filterGroupDate');
                const monthGroup = document.getElementById('filterGroupMonth');
                const yearGroup = document.getElementById('filterGroupYear');

                // Itago muna silang lahat
                dateGroup.classList.add('hidden');
                monthGroup.classList.add('hidden');
                yearGroup.classList.add('hidden');

                // Ipakita ang kailangan base sa pinili
                if (val === 'daily') {
                    dateGroup.classList.remove('hidden');
                } else if (val === 'monthly') {
                    monthGroup.classList.remove('hidden');
                    yearGroup.classList.remove('hidden');
                } else if (val === 'yearly') {
                    yearGroup.classList.remove('hidden');
                }
            });
        }

        const applyWasteHistoryBtn = document.getElementById('applyWasteHistoryBtn');
        if (applyWasteHistoryBtn) {
            applyWasteHistoryBtn.onclick = () => {
                const typeElement = document.getElementById('historyTypeSelect');
                const yearElement = document.getElementById('filterYearSelect');
                const monthElement = document.getElementById('filterMonthSelect');
                const dateElement = document.getElementById('filterDateInput');

                if (!typeElement) return;

                const type = typeElement.value;
                const year = yearElement ? yearElement.value : '';
                const month = monthElement ? monthElement.value : '';
                const date = dateElement ? dateElement.value : '';

                activeViewMode = type;
                let formattedTitle = '';

                if (type === 'daily') {
                    activeFilterValue = { date: date || new Date().toISOString().split('T')[0] };
                    formattedTitle = formatFullDateDisplay(activeFilterValue.date);
                } else if (type === 'monthly') {
                    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                    activeFilterValue = { month, year };
                    formattedTitle = `${monthNames[month]} ${year}`;
                } else if (type === 'yearly') {
                    activeFilterValue = { year };
                    formattedTitle = `Year ${year}`;
                }

                if (defaultTopSection) defaultTopSection.classList.add('hidden');
                if (historyTopSection) historyTopSection.classList.remove('hidden');
                if (historyViewTitleBadge) historyViewTitleBadge.textContent = formattedTitle;

                if (historyModal) historyModal.classList.add('hidden');
                
                // Siguraduhing isang beses lang mag-render
                renderWasteTable();
            };
        }

        if (addForm) {
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const id = document.getElementById('editWasteId').value;
                const inventoryId = document.getElementById('wasteItemName').value;
                const reason = document.getElementById('wasteReason').value;
                const qty = document.getElementById('wasteQty').value;
                const cost = document.getElementById('wasteUnitCost').value || null;

                if (!inventoryId) {
                    showToast('Please select an item');
                    return;
                }
                // recorded_by is auto-assigned from session on backend - no validation needed

                const recordData = {
                    inventoryItemId: parseInt(inventoryId),
                    qty: parseInt(qty),
                    reason: reason,
                    cost: cost ? parseFloat(cost) : 0
                    // recordedByUserId is auto-assigned from session on backend
                };

                let success = false;
                if (id) {
                    // Editing uses the PUT endpoint
                    success = await window.adminAPI.updateWasteRecord(id, recordData);
                } else {
                    success = await window.adminAPI.saveWasteRecord(recordData);
                }

                if (success) {
                    await window.adminAPI.loadWasteRecords();
                    wasteRecords = window.adminAPI.getState().wasteRecords || [];
                    saveRecords();
                    addModal.classList.add('hidden');
                    showToast('Waste record saved');
                } else {
                    showToast('Failed to save waste record');
                }
            });
        }

        document.addEventListener('click', (e) => {
            const dotsBtn = e.target.closest('#wasteLogPage .action-dots-btn');
            
            if (dotsBtn) {
                const rect = dotsBtn.getBoundingClientRect();
                selectedRecordId = dotsBtn.getAttribute('data-id');
                
                dropdownMenu.style.position = 'absolute';
                dropdownMenu.style.top = `${rect.bottom + window.scrollY}px`;
                dropdownMenu.style.left = `${rect.left - 100 + window.scrollX}px`;
                dropdownMenu.classList.remove('hidden');
                
                e.stopPropagation();
            } else if (!e.target.closest('#wasteDropdownMenu')) {
                dropdownMenu.classList.add('hidden');
            }
        });

        const editAction = dropdownMenu.querySelector('.edit-action');
        if (editAction) {
            editAction.addEventListener('click', () => {
                const rec = wasteRecords.find(item => item.id === selectedRecordId);
                if (rec) {
                    document.getElementById('addWasteModalTitle').textContent = 'Edit Waste Record';
                    const submitBtn = document.querySelector('#addWasteForm button[type="submit"]');
                    if (submitBtn) submitBtn.textContent = 'Save Changes';

                    document.getElementById('editWasteId').value = rec.id;
                    // Preselect the inventory item via its id when available
                    if (rec.inventoryId) {
                        document.getElementById('wasteItemName').value = rec.inventoryId;
                    }
                    document.getElementById('wasteReason').value = rec.reason;
                    // recordedBy is auto-assigned from session on backend
                    document.getElementById('wasteQty').value = rec.qty;
                    document.getElementById('wasteUnitCost').value = rec.cost || '';
                    addModal.classList.remove('hidden');
                }
                dropdownMenu.classList.add('hidden');
            });
        }

        const deleteAction = dropdownMenu.querySelector('.delete-action');
        if (deleteAction) {
            deleteAction.addEventListener('click', () => {
                dropdownMenu.classList.add('hidden');

                // Open styled delete modal
                const deleteWasteModal = document.getElementById('deleteWasteModal');
                const deleteWasteModalTitle = document.getElementById('deleteWasteModalTitle');
                const cancelDeleteWasteBtn = document.getElementById('cancelDeleteWasteBtn');
                const confirmDeleteWasteBtn = document.getElementById('confirmDeleteWasteBtn');

                if (deleteWasteModalTitle) {
                    deleteWasteModalTitle.textContent = `Are you sure?`;
                }
                if (deleteWasteModal) {
                    deleteWasteModal.classList.remove('hidden');
                }

                // Store the record ID for confirmation
                deleteWasteModal.dataset.pendingDeleteId = selectedRecordId;

                // Handle cancel
                const handleCancel = () => {
                    if (deleteWasteModal) {
                        deleteWasteModal.classList.add('hidden');
                        delete deleteWasteModal.dataset.pendingDeleteId;
                    }
                    cancelDeleteWasteBtn?.removeEventListener('click', handleCancel);
                    confirmDeleteWasteBtn?.removeEventListener('click', handleConfirm);
                    deleteWasteModal?.removeEventListener('click', handleOverlayClick);
                };

                // Handle confirm
                const handleConfirm = async () => {
                    const pendingId = deleteWasteModal.dataset.pendingDeleteId;
                    if (pendingId) {
                        const success = await window.adminAPI.deleteWasteRecord(pendingId);
                        if (success) {
                            // Re-sync module-local array from refreshed adminState
                            wasteRecords = window.adminAPI.getState().wasteRecords || [];
                            saveRecords();
                            showToast('Waste record deleted');
                        } else {
                            showToast('Failed to delete waste record');
                        }
                    }
                    if (deleteWasteModal) {
                        deleteWasteModal.classList.add('hidden');
                        delete deleteWasteModal.dataset.pendingDeleteId;
                    }
                    cancelDeleteWasteBtn?.removeEventListener('click', handleCancel);
                    confirmDeleteWasteBtn?.removeEventListener('click', handleConfirm);
                    deleteWasteModal?.removeEventListener('click', handleOverlayClick);
                };

                // Handle overlay click
                const handleOverlayClick = (e) => {
                    if (e.target === deleteWasteModal) {
                        handleCancel();
                    }
                };

                if (cancelDeleteWasteBtn) {
                    cancelDeleteWasteBtn.addEventListener('click', handleCancel);
                }
                if (confirmDeleteWasteBtn) {
                    confirmDeleteWasteBtn.addEventListener('click', handleConfirm);
                }
                if (deleteWasteModal) {
                    deleteWasteModal.addEventListener('click', handleOverlayClick);
                }
            });
        }

        // EXPORT MODAL HANDLERS (WASTE)
        const exportBtn = document.getElementById('exportWasteBtn');
        const closeWasteExportChoiceModal = document.getElementById('closeWasteExportChoiceModal');
        const wasteExportPdfChoiceBtn = document.getElementById('wasteExportPdfChoiceBtn');
        const wasteExportCsvChoiceBtn = document.getElementById('wasteExportCsvChoiceBtn');

        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const currentFiltered = getFilteredWasteRecords();
                if (currentFiltered.length === 0) {
                    alert('No records available to export.');
                    return;
                }
                wasteExportChoiceModal.classList.remove('hidden');
            });
        }

        if (closeWasteExportChoiceModal) {
            closeWasteExportChoiceModal.addEventListener('click', () => {
                wasteExportChoiceModal.classList.add('hidden');
            });
        }

        if (wasteExportCsvChoiceBtn) {
            wasteExportCsvChoiceBtn.addEventListener('click', () => {
                const currentFiltered = getFilteredWasteRecords();
                let csvContent = "data:text/csv;charset=utf-8,Date,Item Name,Category,Quantity,Waste Reason,Unit Cost,Recorded By\r\n";
                currentFiltered.forEach(r => {
                    csvContent += `"${r.date}","${r.name}","${r.category}",${r.qty},"${r.reason}",${r.cost},"${r.recordedBy}"\r\n`;
                });
                const link = document.createElement("a");
                link.setAttribute("href", encodeURI(csvContent));
                link.setAttribute("download", `waste_log_report_${new Date().toISOString().split('T')[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                wasteExportChoiceModal.classList.add('hidden');
            });
        }

        if (wasteExportPdfChoiceBtn) {
            wasteExportPdfChoiceBtn.addEventListener('click', () => {
                wasteExportChoiceModal.classList.add('hidden');

                const printTableBody = document.getElementById('printTableBody');
                const printReportDateSubtitle = document.getElementById('printReportDateSubtitle');
                const printDateIssued = document.getElementById('printDateIssued');
                const printArea = document.getElementById('wastePrintArea');

                if (!printTableBody || !printArea) return;
                printTableBody.innerHTML = '';
                const currentFilteredRecords = getFilteredWasteRecords();

                const now = new Date();
                const todayFormatted = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                if (printDateIssued) printDateIssued.textContent = `DATE : ${todayFormatted}`;

                const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                const totalQuantity = currentFilteredRecords.reduce((sum, r) => sum + Number(r.qty || 0), 0);

                if (activeViewMode === 'all') {
                    if (printReportDateSubtitle) printReportDateSubtitle.textContent = "All Waste Records Summary";
                    currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'daily') {
                    if (printReportDateSubtitle) printReportDateSubtitle.textContent = formatFullDateDisplay(activeFilterValue.date);
                    currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'monthly') {
                    const monthIndex = Number(activeFilterValue.month);
                    const year = activeFilterValue.year;
                    if (printReportDateSubtitle) printReportDateSubtitle.textContent = `${monthsMap[monthIndex]} ${year}`;
                    currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'yearly') {
                    const year = activeFilterValue.year;
                    if (printReportDateSubtitle) printReportDateSubtitle.textContent = year;

                    const groupedRecords = {};
                    currentFilteredRecords.forEach(r => {
                        const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                        if (!groupedRecords[mIndex]) groupedRecords[mIndex] = [];
                        groupedRecords[mIndex].push(r);
                    });

                    Object.keys(groupedRecords).sort((a, b) => Number(a) - Number(b)).forEach(mIndex => {
                        const groupRow = document.createElement('tr');
                        groupRow.className = 'section-group-row';
                        groupRow.innerHTML = `<td colspan="7">${monthsMap[mIndex]}</td>`;
                        printTableBody.appendChild(groupRow);
                        groupedRecords[mIndex].forEach(r => printTableBody.appendChild(createPrintRow(r)));
                    });
                }

                const totalRow = document.createElement('tr');
                totalRow.className = 'total-row';
                totalRow.innerHTML = `<td colspan="7">Total: ${totalQuantity}</td>`;
                printTableBody.appendChild(totalRow);

                printArea.classList.remove('hidden');
                printArea.style.display = 'block';

                const { jsPDF } = window.jspdf;
                html2canvas(printArea, { scale: 2 }).then(canvas => {
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                    
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save(`waste_log_report_${new Date().toISOString().split('T')[0]}.pdf`);
                    
                    printArea.style.display = 'none';
                    printArea.classList.add('hidden');
                }).catch(err => {
                    console.error(err);
                    alert('Failed to generate PDF.');
                    printArea.style.display = 'none';
                    printArea.classList.add('hidden');
                });
            });
        }

        const triggerPrint = () => {
            const printTableBody = document.getElementById('printTableBody');
            const printReportDateSubtitle = document.getElementById('printReportDateSubtitle');
            const printDateIssued = document.getElementById('printDateIssued');

            if (!printTableBody) return;
            printTableBody.innerHTML = '';
            const currentFilteredRecords = getFilteredWasteRecords();

            const now = new Date();
            const todayFormatted = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
            if (printDateIssued) printDateIssued.textContent = `DATE : ${todayFormatted}`;

            const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const totalQuantity = currentFilteredRecords.reduce((sum, r) => sum + Number(r.qty || 0), 0);

            if (activeViewMode === 'all') {
                if (printReportDateSubtitle) printReportDateSubtitle.textContent = "All Waste Records Summary";
                currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'daily') {
                if (printReportDateSubtitle) printReportDateSubtitle.textContent = formatFullDateDisplay(activeFilterValue.date);
                currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'monthly') {
                const monthIndex = Number(activeFilterValue.month);
                const year = activeFilterValue.year;
                if (printReportDateSubtitle) printReportDateSubtitle.textContent = `${monthsMap[monthIndex]} ${year}`;
                currentFilteredRecords.forEach(r => printTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'yearly') {
                const year = activeFilterValue.year;
                if (printReportDateSubtitle) printReportDateSubtitle.textContent = year;

                const groupedRecords = {};
                currentFilteredRecords.forEach(r => {
                    const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                    if (!groupedRecords[mIndex]) groupedRecords[mIndex] = [];
                    groupedRecords[mIndex].push(r);
                });

                Object.keys(groupedRecords).sort((a, b) => Number(a) - Number(b)).forEach(mIndex => {
                    const groupRow = document.createElement('tr');
                    groupRow.className = 'section-group-row';
                    groupRow.innerHTML = `<td colspan="7">${monthsMap[mIndex]}</td>`;
                    printTableBody.appendChild(groupRow);
                    groupedRecords[mIndex].forEach(r => printTableBody.appendChild(createPrintRow(r)));
                });
            }

            const totalRow = document.createElement('tr');
            totalRow.className = 'total-row';
            totalRow.innerHTML = `<td colspan="7">Total: ${totalQuantity}</td>`;
            printTableBody.appendChild(totalRow);

            window.print();
        };

        const printBtnHist = document.querySelector('#wasteHistoryTopSection #printWasteBtn');
        if (printBtnHist) printBtnHist.addEventListener('click', triggerPrint);

        const backBtn = document.getElementById('backToDefaultWasteBtn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                activeViewMode = 'all'; 
                activeFilterValue = {};
                
                defaultTopSection.classList.remove('hidden');
                historyTopSection.classList.add('hidden');
                
                currentCategoryFilter = 'All';
                document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
                const allTab = document.querySelector('.filter-tab[data-category="All"]');
                if (allTab) allTab.classList.add('active');
                
                if (document.getElementById('wasteSearchInput')) {
                    document.getElementById('wasteSearchInput').value = '';
                }
                currentSearchQuery = '';

                renderWasteTable();
            });
        }
    }

    function createPrintRow(r) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${formatDateDisplay(r.date)}</td>
            <td>${r.name}</td>
            <td>${r.category}</td>
            <td>${r.qty}</td>
            <td>${r.reason}</td>
            <td>${r.cost}</td>
            <td>${r.recordedBy}</td>
        `;
        return tr;
    }

    initWasteModule();

    // Export for cross-module refresh (admin-api.js delete flows)
    window.renderWasteTable = renderWasteTable;
    window.loadWasteRecordsLocal = loadWasteRecords;
});

// ==========================================
// STAFF BREAKAGE LOG MODULE
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    let breakageRecords = [];
    let breakageUsers = [];
    let wasteUsers = [];
    let breakageInventoryItems = [];

    let currentSearchQuery = '';
    let activeViewMode = 'all';
    let activeFilterValue = {};

    const tableBody = document.getElementById('breakageTableBody');

    const defaultTopSection = document.getElementById('breakageDefaultTopSection');
    const historyTopSection = document.getElementById('breakageHistoryTopSection');
    const breakageHistoryTitleBadge = document.getElementById('breakageHistoryTitleBadge');

    const addModal = document.getElementById('addBreakageModal');
    const historyModal = document.getElementById('breakageHistoryModal');
    const exportChoiceModal = document.getElementById('exportChoiceModal');
    const addForm = document.getElementById('addBreakageForm');
    const dropdownMenu = document.getElementById('breakageDropdownMenu');

    let selectedRecordId = null;

    async function initBreakageModule() {
        await Promise.all([
            loadBreakageRecords(),
            loadBreakageDropdowns()
        ]);
        renderBreakageTable();
        setupEventListeners();
    }

    async function loadBreakageRecords() {
        try {
            if (window.adminAPI && window.adminAPI.loadBreakageRecords) {
                await window.adminAPI.loadBreakageRecords();
                breakageRecords = window.adminAPI.getState().breakageRecords || [];
            }
        } catch (error) {
            console.error('Failed to load breakage records:', error);
        }
    }

    async function loadBreakageDropdowns() {
        try {
            if (window.adminAPI && window.adminAPI.loadBreakageUsers) {
                breakageUsers = await window.adminAPI.loadBreakageUsers();
            }
            if (window.adminAPI && window.adminAPI.loadWasteUsers) {
                wasteUsers = await window.adminAPI.loadWasteUsers();
            }
            if (window.adminAPI && window.adminAPI.loadWasteInventoryItems) {
                breakageInventoryItems = await window.adminAPI.loadWasteInventoryItems();
            }
            populateBreakageDropdowns();
        } catch (error) {
            console.error('Failed to load breakage dropdowns:', error);
        }
    }

    function populateBreakageDropdowns() {
        const staffSelect = document.getElementById('breakageStaffName');

        if (staffSelect) {
            staffSelect.innerHTML = '<option value="">Select Staff</option>';
            breakageUsers.forEach(user => {
                const opt = document.createElement('option');
                opt.value = user.id;
                opt.textContent = user.display_name;
                staffSelect.appendChild(opt);
            });
        }
        // recordedBy is auto-assigned from session on backend - no dropdown needed
    }

    function saveRecords() {
        renderBreakageTable();
    }

    function renderBreakageTable() {
        if (!tableBody) return;
        tableBody.innerHTML = '';
        let filtered = getFilteredBreakageRecords();

        if (filtered.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #7f8c8d; padding: 24px;">No breakage records found.</td></tr>`;
            return;
        }

        if (activeViewMode === 'yearly') {
            const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const grouped = {};
            filtered.forEach(r => {
                const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                if (!grouped[mIndex]) grouped[mIndex] = [];
                grouped[mIndex].push(r);
            });

            Object.keys(grouped).sort((a,b) => a - b).forEach(mIndex => {
                const groupRow = document.createElement('tr');
                groupRow.className = 'section-group-row';
                groupRow.innerHTML = `<td colspan="7">${monthsMap[mIndex]}</td>`;
                tableBody.appendChild(groupRow);

                grouped[mIndex].forEach(r => appendRow(r));
            });
        } else {
            filtered.forEach(r => appendRow(r));
        }
    }

    function getFilteredBreakageRecords() {
        return breakageRecords.filter(r => {
            if (currentSearchQuery && 
                !r.name.toLowerCase().includes(currentSearchQuery.toLowerCase()) && 
                !r.staffName.toLowerCase().includes(currentSearchQuery.toLowerCase()) &&
                !r.assigned.toLowerCase().includes(currentSearchQuery.toLowerCase())) {
                return false;
            }
            
            if (activeViewMode === 'daily') {
                if (r.date !== activeFilterValue.date) return false;
            } else if (activeViewMode === 'monthly') {
                const d = new Date(r.date + 'T00:00:00');
                if (d.getMonth() !== Number(activeFilterValue.month) || d.getFullYear() !== Number(activeFilterValue.year)) return false;
            } else if (activeViewMode === 'yearly') {
                const d = new Date(r.date + 'T00:00:00');
                if (d.getFullYear() !== Number(activeFilterValue.year)) return false;
            }
            return true;
        });
    }

    function appendRow(r) {
        const tr = document.createElement('tr');
        const formattedDate = formatDateDisplay(r.date);
        tr.innerHTML = `
            <td>${formattedDate}</td>
            <td>${escapeHTML(r.name)}</td>
            <td>${escapeHTML(r.staffName)}</td>
            <td>${r.qty}</td>
            <td>${escapeHTML(r.assigned)}</td>
            <td>${escapeHTML(r.recordedBy)}</td>
            <td>
                <button class="action-dots-btn" data-id="${r.id}">
                    <i class='bx bx-dots-horizontal-rounded'></i>
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    }

    function formatDateDisplay(dateStr) {
        if (!dateStr) return '';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', options);
    }

    function formatFullDateDisplay(dateStr) {
        if (!dateStr) return '';
        const options = { month: 'long', day: 'numeric', year: 'numeric' };
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', options);
    }

    function setupEventListeners() {
        const breakageSearchInput = document.getElementById('breakageSearchInput');
        if (breakageSearchInput) {
            breakageSearchInput.addEventListener('input', (e) => {
                currentSearchQuery = e.target.value.trim();
                renderBreakageTable();
            });
        }

        const openAddBreakageModalBtn = document.getElementById('openAddBreakageModalBtn');
        if (openAddBreakageModalBtn) {
            openAddBreakageModalBtn.addEventListener('click', () => {
                document.getElementById('addBreakageModalTitle').textContent = 'Add Staff Breakage';
                const submitBtn = document.querySelector('#addBreakageForm button[type="submit"]');
                if (submitBtn) submitBtn.textContent = 'Add';

                document.getElementById('editBreakageId').value = '';
                document.getElementById('addBreakageForm').reset();
                // Reset fields to first option / clear text
                const itemInput = document.getElementById('breakageItemName');
                const staffSelect = document.getElementById('breakageStaffName');
                const assignedSelect = document.getElementById('breakageAssigned');
                if (itemInput) itemInput.value = '';
                if (staffSelect) staffSelect.selectedIndex = 0;
                if (assignedSelect) assignedSelect.selectedIndex = 0;
                // recordedBy is auto-assigned from session on backend
                addModal.classList.remove('hidden');
            });
        }

        const closeAddBreakageModal = document.getElementById('closeAddBreakageModal');
        if (closeAddBreakageModal) closeAddBreakageModal.addEventListener('click', () => addModal.classList.add('hidden'));

        const openBreakageHistoryModalBtn = document.getElementById('openBreakageHistoryModalBtn');
        if (openBreakageHistoryModalBtn) {
            openBreakageHistoryModalBtn.addEventListener('click', () => {
                const breakageHistoryTypeSelect = document.getElementById('breakageHistoryTypeSelect');
                if (breakageHistoryTypeSelect) breakageHistoryTypeSelect.value = 'daily';
                
                // I-reset muna lahat para siguradong iisa lang ang litaw
                document.getElementById('breakageFilterGroupDate').classList.remove('hidden');
                document.getElementById('breakageFilterGroupMonth').classList.add('hidden');
                document.getElementById('breakageFilterGroupYear').classList.add('hidden');
                
                historyModal.classList.remove('hidden');
            });
        }
        
        const closeBreakageHistoryModal = document.getElementById('closeBreakageHistoryModal');
        if (closeBreakageHistoryModal) closeBreakageHistoryModal.addEventListener('click', () => historyModal.classList.add('hidden'));

        const historyTypeSelect = document.getElementById('historyTypeSelect');
        if (historyTypeSelect) {
            historyTypeSelect.addEventListener('change', (e) => {
                const val = e.target.value;
                const dateGroup = document.getElementById('filterGroupDate');
                const monthGroup = document.getElementById('filterGroupMonth');
                const yearGroup = document.getElementById('filterGroupYear');

                // Itago muna lahat
                dateGroup.classList.add('hidden');
                monthGroup.classList.add('hidden');
                yearGroup.classList.add('hidden');

                // Ipakita ang tamang field(s) depende sa pinili
                if (val === 'daily') {
                    dateGroup.classList.remove('hidden');
                } else if (val === 'monthly') {
                    monthGroup.classList.remove('hidden');
                    yearGroup.classList.remove('hidden');
                } else if (val === 'yearly') {
                    yearGroup.classList.remove('hidden');
                }
            });
        }

        const applyBreakageHistoryBtn = document.getElementById('applyBreakageHistoryBtn');
        if (applyBreakageHistoryBtn) {
            applyBreakageHistoryBtn.addEventListener('click', () => {
                const type = document.getElementById('breakageHistoryTypeSelect').value;
                const year = document.getElementById('breakageFilterYearSelect').value;
                const month = document.getElementById('breakageFilterMonthSelect').value;
                const date = document.getElementById('breakageFilterDateInput').value;

                activeViewMode = type;
                let formattedTitle = '';

                if (type === 'daily') {
                    activeFilterValue = { date: date || new Date().toISOString().split('T')[0] };
                    formattedTitle = formatFullDateDisplay(activeFilterValue.date);
                } else if (type === 'monthly') {
                    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                    activeFilterValue = { month, year };
                    formattedTitle = `${monthNames[month]} ${year}`;
                } else if (type === 'yearly') {
                    activeFilterValue = { year };
                    formattedTitle = `Year ${year}`;
                }

                defaultTopSection.classList.add('hidden');
                historyTopSection.classList.remove('hidden');
                breakageHistoryTitleBadge.textContent = formattedTitle;

                historyModal.classList.add('hidden');
                renderBreakageTable();
            });
        }

        if (addForm) {
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const id = document.getElementById('editBreakageId').value;
                const itemTyped = document.getElementById('breakageItemName').value.trim();
                const staffId = document.getElementById('breakageStaffName').value;
                const qty = document.getElementById('breakageQty').value;
                const unitCost = document.getElementById('breakageUnitCost').value;

                if (!itemTyped) {
                    showToast('Please type the broken item name');
                    return;
                }
                if (!staffId) {
                    showToast('Please select staff');
                    return;
                }
                // recorded_by is auto-assigned from session on backend - no validation needed

                const recordData = {
                    itemTyped: itemTyped,
                    qty: parseInt(qty),
                    description: 'Breakage recorded',
                    staffId: parseInt(staffId),
                    unitCost: unitCost ? parseFloat(unitCost) : 0
                    // recordedByUserId is auto-assigned from session on backend
                };

                let success = false;
                if (id) {
                    // Editing uses the PUT endpoint
                    success = await window.adminAPI.updateBreakageRecord(id, recordData);
                } else {
                    success = await window.adminAPI.saveBreakageRecord(recordData);
                }

                if (success) {
                    await window.adminAPI.loadBreakageRecords();
                    breakageRecords = window.adminAPI.getState().breakageRecords || [];
                    saveRecords();
                    addModal.classList.add('hidden');
                    showToast('Breakage record saved');
                } else {
                    showToast('Failed to save breakage record');
                }
            });
        }

        document.addEventListener('click', (e) => {
            const dotsBtn = e.target.closest('#staffBreakageLogPage .action-dots-btn');
            
            if (dotsBtn) {
                const rect = dotsBtn.getBoundingClientRect();
                selectedRecordId = dotsBtn.getAttribute('data-id');
                
                dropdownMenu.style.position = 'absolute';
                dropdownMenu.style.top = `${rect.bottom + window.scrollY}px`;
                dropdownMenu.style.left = `${rect.left - 100 + window.scrollX}px`;
                dropdownMenu.classList.remove('hidden');
                
                e.stopPropagation();
            } else if (!e.target.closest('#breakageDropdownMenu')) {
                dropdownMenu.classList.add('hidden');
            }
        });

        const editAction = dropdownMenu.querySelector('.edit-action');
        if (editAction) {
            editAction.addEventListener('click', () => {
                const rec = breakageRecords.find(item => item.id === selectedRecordId);
                if (rec) {
                    document.getElementById('addBreakageModalTitle').textContent = 'Edit Staff Breakage';
                    const submitBtn = document.querySelector('#addBreakageForm button[type="submit"]');
                    if (submitBtn) submitBtn.textContent = 'Save Changes';

                    document.getElementById('editBreakageId').value = rec.id;
                    document.getElementById('breakageItemName').value = rec.name || '';
                    document.getElementById('breakageStaffName').value = rec.staffId || '';
                    // recordedBy is auto-assigned from session on backend
                    document.getElementById('breakageQty').value = rec.qty;
                    document.getElementById('breakageUnitCost').value = rec.unitCost || '';
                    addModal.classList.remove('hidden');
                }
                dropdownMenu.classList.add('hidden');
            });
        }

        const deleteAction = dropdownMenu.querySelector('.delete-action');
        if (deleteAction) {
            deleteAction.addEventListener('click', () => {
                dropdownMenu.classList.add('hidden');

                // Open styled delete modal
                const deleteBreakageModal = document.getElementById('deleteBreakageModal');
                const deleteBreakageModalTitle = document.getElementById('deleteBreakageModalTitle');
                const cancelDeleteBreakageBtn = document.getElementById('cancelDeleteBreakageBtn');
                const confirmDeleteBreakageBtn = document.getElementById('confirmDeleteBreakageBtn');

                if (deleteBreakageModalTitle) {
                    deleteBreakageModalTitle.textContent = `Are you sure?`;
                }
                if (deleteBreakageModal) {
                    deleteBreakageModal.classList.remove('hidden');
                }

                // Store the record ID for confirmation
                deleteBreakageModal.dataset.pendingDeleteId = selectedRecordId;

                // Handle cancel
                const handleCancel = () => {
                    if (deleteBreakageModal) {
                        deleteBreakageModal.classList.add('hidden');
                        delete deleteBreakageModal.dataset.pendingDeleteId;
                    }
                    cancelDeleteBreakageBtn?.removeEventListener('click', handleCancel);
                    confirmDeleteBreakageBtn?.removeEventListener('click', handleConfirm);
                    deleteBreakageModal?.removeEventListener('click', handleOverlayClick);
                };

                // Handle confirm
                const handleConfirm = async () => {
                    const pendingId = deleteBreakageModal.dataset.pendingDeleteId;
                    if (pendingId) {
                        const success = await window.adminAPI.deleteBreakageRecord(pendingId);
                        if (success) {
                            // Re-sync module-local array from refreshed adminState
                            breakageRecords = window.adminAPI.getState().breakageRecords || [];
                            saveRecords();
                            showToast('Breakage record deleted');
                        } else {
                            showToast('Failed to delete breakage record');
                        }
                    }
                    if (deleteBreakageModal) {
                        deleteBreakageModal.classList.add('hidden');
                        delete deleteBreakageModal.dataset.pendingDeleteId;
                    }
                    cancelDeleteBreakageBtn?.removeEventListener('click', handleCancel);
                    confirmDeleteBreakageBtn?.removeEventListener('click', handleConfirm);
                    deleteBreakageModal?.removeEventListener('click', handleOverlayClick);
                };

                // Handle overlay click
                const handleOverlayClick = (e) => {
                    if (e.target === deleteBreakageModal) {
                        handleCancel();
                    }
                };

                if (cancelDeleteBreakageBtn) {
                    cancelDeleteBreakageBtn.addEventListener('click', handleCancel);
                }
                if (confirmDeleteBreakageBtn) {
                    confirmDeleteBreakageBtn.addEventListener('click', handleConfirm);
                }
                if (deleteBreakageModal) {
                    deleteBreakageModal.addEventListener('click', handleOverlayClick);
                }
            });
        }

        // EXPORT MODAL HANDLERS (BREAKAGE)
        const exportBtn = document.getElementById('exportBreakageBtn');
        const closeExportChoiceModal = document.getElementById('closeExportChoiceModal');
        const exportPdfChoiceBtn = document.getElementById('exportPdfChoiceBtn');
        const exportCsvChoiceBtn = document.getElementById('exportCsvChoiceBtn');

        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const currentFiltered = getFilteredBreakageRecords();
                if (currentFiltered.length === 0) {
                    alert('No records available to export.');
                    return;
                }
                exportChoiceModal.classList.remove('hidden');
            });
        }

        if (closeExportChoiceModal) {
            closeExportChoiceModal.addEventListener('click', () => {
                exportChoiceModal.classList.add('hidden');
            });
        }

        if (exportCsvChoiceBtn) {
            exportCsvChoiceBtn.addEventListener('click', () => {
                const currentFiltered = getFilteredBreakageRecords();
                let csvContent = "data:text/csv;charset=utf-8,Date,Item Name,Staff Name,Quantity,Assigned,Recorded By\r\n";
                currentFiltered.forEach(r => {
                    csvContent += `"${r.date}","${r.name}","${r.staffName}",${r.qty},"${r.assigned}","${r.recordedBy}"\r\n`;
                });
                const link = document.createElement("a");
                link.setAttribute("href", encodeURI(csvContent));
                link.setAttribute("download", `staff_breakage_report_${new Date().toISOString().split('T')[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                exportChoiceModal.classList.add('hidden');
            });
        }

        if (exportPdfChoiceBtn) {
            exportPdfChoiceBtn.addEventListener('click', () => {
                exportChoiceModal.classList.add('hidden');

                const printBreakageTableBody = document.getElementById('printBreakageTableBody');
                const printBreakageReportDateSubtitle = document.getElementById('printBreakageReportDateSubtitle');
                const printBreakageDateIssued = document.getElementById('printBreakageDateIssued');
                const printArea = document.getElementById('breakagePrintArea');

                if (!printBreakageTableBody || !printArea) return;
                printBreakageTableBody.innerHTML = '';
                const currentFilteredRecords = getFilteredBreakageRecords();

                const now = new Date();
                const todayFormatted = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                if (printBreakageDateIssued) printBreakageDateIssued.textContent = `DATE : ${todayFormatted}`;

                const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                const totalQuantity = currentFilteredRecords.reduce((sum, r) => sum + Number(r.qty || 0), 0);

                if (activeViewMode === 'all') {
                    if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = "All Breakage Records Summary";
                    currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'daily') {
                    if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = formatFullDateDisplay(activeFilterValue.date);
                    currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'monthly') {
                    const monthIndex = Number(activeFilterValue.month);
                    const year = activeFilterValue.year;
                    if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = `${monthsMap[monthIndex]} ${year}`;
                    currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
                } else if (activeViewMode === 'yearly') {
                    const year = activeFilterValue.year;
                    if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = year;

                    const groupedRecords = {};
                    currentFilteredRecords.forEach(r => {
                        const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                        if (!groupedRecords[mIndex]) groupedRecords[mIndex] = [];
                        groupedRecords[mIndex].push(r);
                    });

                    Object.keys(groupedRecords).sort((a, b) => Number(a) - Number(b)).forEach(mIndex => {
                        const groupRow = document.createElement('tr');
                        groupRow.className = 'section-group-row';
                        groupRow.innerHTML = `<td colspan="6">${monthsMap[mIndex]}</td>`;
                        printBreakageTableBody.appendChild(groupRow);
                        groupedRecords[mIndex].forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
                    });
                }

                const totalRow = document.createElement('tr');
                totalRow.className = 'total-row';
                totalRow.innerHTML = `<td colspan="6">Total: ${totalQuantity}</td>`;
                printBreakageTableBody.appendChild(totalRow);

                printArea.classList.remove('hidden');
                printArea.style.display = 'block';

                const { jsPDF } = window.jspdf;
                html2canvas(printArea, { scale: 2 }).then(canvas => {
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                    
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save(`staff_breakage_report_${new Date().toISOString().split('T')[0]}.pdf`);
                    
                    printArea.style.display = 'none';
                    printArea.classList.add('hidden');
                }).catch(err => {
                    console.error(err);
                    alert('Failed to generate PDF.');
                    printArea.style.display = 'none';
                    printArea.classList.add('hidden');
                });
            });
        }

        const triggerPrint = () => {
            const printBreakageTableBody = document.getElementById('printBreakageTableBody');
            const printBreakageReportDateSubtitle = document.getElementById('printBreakageReportDateSubtitle');
            const printBreakageDateIssued = document.getElementById('printBreakageDateIssued');

            if (!printBreakageTableBody) return;
            printBreakageTableBody.innerHTML = '';
            const currentFilteredRecords = getFilteredBreakageRecords();

            const now = new Date();
            const todayFormatted = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
            if (printBreakageDateIssued) printBreakageDateIssued.textContent = `DATE : ${todayFormatted}`;

            const monthsMap = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const totalQuantity = currentFilteredRecords.reduce((sum, r) => sum + Number(r.qty || 0), 0);

            if (activeViewMode === 'all') {
                if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = "All Breakage Records Summary";
                currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'daily') {
                if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = formatFullDateDisplay(activeFilterValue.date);
                currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'monthly') {
                const monthIndex = Number(activeFilterValue.month);
                const year = activeFilterValue.year;
                if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = `${monthsMap[monthIndex]} ${year}`;
                currentFilteredRecords.forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
            } else if (activeViewMode === 'yearly') {
                const year = activeFilterValue.year;
                if (printBreakageReportDateSubtitle) printBreakageReportDateSubtitle.textContent = year;

                const groupedRecords = {};
                currentFilteredRecords.forEach(r => {
                    const mIndex = new Date(r.date + 'T00:00:00').getMonth();
                    if (!groupedRecords[mIndex]) groupedRecords[mIndex] = [];
                    groupedRecords[mIndex].push(r);
                });

                Object.keys(groupedRecords).sort((a, b) => Number(a) - Number(b)).forEach(mIndex => {
                    const groupRow = document.createElement('tr');
                    groupRow.className = 'section-group-row';
                    groupRow.innerHTML = `<td colspan="6">${monthsMap[mIndex]}</td>`;
                    printBreakageTableBody.appendChild(groupRow);
                    groupedRecords[mIndex].forEach(r => printBreakageTableBody.appendChild(createPrintRow(r)));
                });
            }

            const totalRow = document.createElement('tr');
            totalRow.className = 'total-row';
            totalRow.innerHTML = `<td colspan="6">Total: ${totalQuantity}</td>`;
            printBreakageTableBody.appendChild(totalRow);

            window.print();
        };

        const printBtnHist = document.querySelector('#breakageHistoryTopSection #printBreakageBtn');
        if (printBtnHist) printBtnHist.addEventListener('click', triggerPrint);

        const backBtn = document.getElementById('backToDefaultBreakageBtn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                activeViewMode = 'all'; 
                activeFilterValue = {};
                
                defaultTopSection.classList.remove('hidden');
                historyTopSection.classList.add('hidden');
                
                if (document.getElementById('breakageSearchInput')) {
                    document.getElementById('breakageSearchInput').value = '';
                }
                currentSearchQuery = '';

                renderBreakageTable();
            });
        }
    }

    function createPrintRow(r) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${formatDateDisplay(r.date)}</td>
            <td>${r.name}</td>
            <td>${r.staffName}</td>
            <td>${r.qty}</td>
            <td>${r.assigned}</td>
            <td>${r.recordedBy}</td>
        `;
        return tr;
    }

    initBreakageModule();

    // Export for cross-module refresh (admin-api.js delete flows)
    window.renderBreakageTable = renderBreakageTable;
    window.loadBreakageRecordsLocal = loadBreakageRecords;
});

// ==========================================
// // DELIVERY ORDERS MODULE - LIVE API
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    let deliveryRecords = [];

    // Category -> sub-type options for the delivery modal Type field
    const deliveryCategoriesMap = {
        "Kitchen": ["Burgers & Sandwiches", "Rice Meals", "Pasta", "Appetizers", "Soup & Salad"],
        "Cake & Pastry": ["Cakes", "Pastries", "Breads"],
        "Beverage": ["Coffee Based", "Non-Coffee Based", "Others"]
    };

    const uomOptions = ['Serving', 'Loaf', 'Pc', 'Kg', 'Bottle'];

    let currentSearch = '';
    let currentStatusFilter = 'All';
    // Local (Asia/Manila) date string - toISOString() gives UTC, which is the
    // previous day until 8am PHT and would filter out every same-day record.
    function localDateStr(d = new Date()) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    let currentDateFilter = localDateStr();
    let selectedRecordId = null;
    let editingRecordId = null;

    const tableBody = document.getElementById('deliveryTableBody');
    const countConfirmedEl = document.getElementById('countConfirmed');
    const countNotDeliveredEl = document.getElementById('countNotDelivered');
    const countNewMenuEl = document.getElementById('countNewMenu');
    const countPartialEl = document.getElementById('countPartial');
    const addModal = document.getElementById('addDeliveryModal');
    const addForm = document.getElementById('addDeliveryForm');
    const dateInput = document.getElementById('deliveryDateFilter');
    const dropdownMenu = document.getElementById('deliveryDropdownMenu');

    // ==========================================
    // SUGGESTED RESTOCKS (AUTO-DETECTED)
    // ==========================================
    const restocksGrid = document.getElementById('suggestedRestocksGrid');
    const restocksEmpty = document.getElementById('restocksEmpty');
    const restocksLastUpdate = document.getElementById('restocksLastUpdate');
    const suggestedRestocksSection = document.getElementById('suggestedRestocksSection');

    function escHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[ch]);
    }

    function computeSuggestedQty(currentStock, minStock) {
        const cur = Number(currentStock) || 0;
        const min = Number(minStock) || 0;
        const suggested = Math.max(min * 2 - cur, min);
        return Math.ceil(suggested);
    }

    function renderSuggestedRestocks(alerts) {
        if (!restocksGrid || !restocksEmpty) return;

        // Filter for Orange (low_stock: 0 < stock <= min) and Red (out_of_stock: stock <= 0)
        const actionable = (alerts || []).filter(a => {
            if (a.severity === 'red' || a.status === 'out_of_stock') return true;
            if (a.severity === 'orange' || a.status === 'low_stock') return true;
            return false;
        });

        // Red (urgent) items first, then orange
        actionable.sort((a, b) => {
            const aRed = (a.severity === 'red' || a.status === 'out_of_stock') ? 0 : 1;
            const bRed = (b.severity === 'red' || b.status === 'out_of_stock') ? 0 : 1;
            if (aRed !== bRed) return aRed - bRed;
            return (Number(a.current_qty) || 0) - (Number(b.current_qty) || 0);
        });

        if (actionable.length === 0) {
            restocksGrid.innerHTML = '';
            restocksEmpty.style.display = 'flex';
            if (restocksLastUpdate) {
                restocksLastUpdate.textContent =
                    'Checked ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
            return;
        }

        restocksEmpty.style.display = 'none';

        restocksGrid.innerHTML = actionable.map(alert => {
            const isUrgent = (alert.severity === 'red' || alert.status === 'out_of_stock');
            const current = Number(alert.current_qty) || 0;
            const min = Number(alert.min_stock) || 0;
            const unit = alert.unit || 'pcs';
            const suggested = computeSuggestedQty(current, min);
            const category = escHtml(alert.category || 'Uncategorized');

            return `
                <div class="restock-card ${isUrgent ? 'restock-urgent' : 'restock-low'}"
                     data-item-name="${escHtml(alert.item_name)}"
                     data-unit="${escHtml(unit)}"
                     data-current="${current}"
                     data-min="${min}"
                     data-suggested="${suggested}"
                     data-category="${category}">
                    <div class="restock-card-top">
                        <div>
                            <div class="restock-item-name">${escHtml(alert.item_name)}</div>
                            <div class="restock-category">${category}</div>
                        </div>
                        <span class="restock-badge ${isUrgent ? 'badge-out-of-stock' : 'badge-low-stock'}">
                            ${isUrgent ? 'URGENT • OUT OF STOCK' : 'LOW STOCK'}
                        </span>
                    </div>
                    <div class="restock-stock-info">
                        Current stock: <strong>${current} ${escHtml(unit)}</strong> &nbsp;|&nbsp;
                        Min stock: <strong>${min} ${escHtml(unit)}</strong>
                    </div>
                    <div class="restock-suggested">
                        Suggested restock: <strong>${suggested} ${escHtml(unit)}</strong>
                    </div>
                    <button type="button" class="btn-create-restock-delivery">
                        <i class='bx bx-truck'></i> Create Delivery Order
                    </button>
                </div>
            `;
        }).join('');

        if (restocksLastUpdate) {
            restocksLastUpdate.textContent =
                'Checked ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
                ' • ' + actionable.length + ' item(s) need restocking';
        }
    }

    async function loadSuggestedRestocks() {
        if (!restocksGrid) return;
        try {
            const result = await window.api.getStockAlerts();
            if (result.ok && result.data?.stock_alerts) {
                renderSuggestedRestocks(result.data.stock_alerts);
            }
        } catch (error) {
            console.warn('Failed to load stock alerts for suggested restocks:', error);
        }
    }

    function openDeliveryModalFromRestock(card) {
        if (!card || !addModal) return;

        const itemName = card.getAttribute('data-item-name') || '';
        const current = parseFloat(card.getAttribute('data-current')) || 0;
        const min = parseFloat(card.getAttribute('data-min')) || 0;
        const suggested = parseFloat(card.getAttribute('data-suggested')) || 0;
        const isUrgent = card.classList.contains('restock-urgent');
        // Out-of-stock (urgent) restocks use Beginning Inventory mode
        addModal.dataset.isBeginningInventory = isUrgent ? '1' : '0';
        updateDeliveryQtyLabel();

        // Pre-fill the Add Delivery modal
        const modalTitle = document.getElementById('deliveryModalTitle');
        if (modalTitle) modalTitle.textContent = 'Auto-Suggested Restock';

        const submitBtn = document.querySelector('#addDeliveryForm button[type="submit"]');
        if (submitBtn) submitBtn.textContent = 'Create Delivery Order';

        document.getElementById('editDeliveryId').value = '';
        if (addForm) addForm.reset();

        const nameInput = document.getElementById('delItemName');
        if (nameInput) nameInput.value = itemName;

        // Map UOM select options to the alert's unit where possible
        const uomSelect = document.getElementById('delUom');
        if (uomSelect) {
            const unitLower = (card.getAttribute('data-unit') || '').toLowerCase();
            const match = Array.from(uomSelect.options).find(
                opt => opt.value.toLowerCase() === unitLower ||
                       opt.value.toLowerCase().startsWith(unitLower)
            );
            if (match) uomSelect.value = match.value;
        }

        // Quantity = suggested restock amount
        const qtyInput = document.getElementById('delBeginning');
        if (qtyInput) qtyInput.value = suggested;

        const minStockInput = document.getElementById('delMinStock');
        if (minStockInput) minStockInput.value = min;

        // Type: "Auto-suggested restock (URGENT)" for red items
        const typeInput = document.getElementById('delItemType');
        if (typeInput) typeInput.value = isUrgent ? 'Auto-suggested restock (URGENT)' : 'Auto-suggested restock';

        // Category from the alert
        const catInput = document.getElementById('delCategory');
        if (catInput) {
            const rawCat = card.getAttribute('data-category') || 'Kitchen';
            const mainCat = ['Kitchen', 'Beverage', 'Cake & Pastry'].includes(rawCat)
                ? rawCat
                : (rawCat.match(/cake|pastr|bread/i) ? 'Cake & Pastry'
                    : rawCat.match(/coffee|beverage|drink/i) ? 'Beverage'
                    : 'Kitchen');
            catInput.value = mainCat;
            if (typeof updateDeliveryTypeOptions === 'function') {
                updateDeliveryTypeOptions(mainCat);
            }
        }

        const dateField = document.getElementById('delDate');
        if (dateField) dateField.value = currentDateFilter;

        addModal.classList.remove('hidden');
    }

    function setupRestocksListeners() {
        if (!restocksGrid) return;

        restocksGrid.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-create-restock-delivery');
            if (!btn) return;
            const card = btn.closest('.restock-card');
            openDeliveryModalFromRestock(card);
        });

        // Refresh suggested restocks every 30s
        setInterval(loadSuggestedRestocks, 30000);
    }

    async function initDeliveryModule() {
        if (!tableBody) return;
        // Register ALL listeners FIRST so a slow/failed API call can never
        // leave the Delivery Orders page with unresponsive buttons.
        setupDeliveryListeners();
        setupRestocksListeners();
        if (dateInput) dateInput.value = currentDateFilter;
        try {
            await loadDeliveryRecords();
            renderDeliveryTable();
        } catch (e) {
            console.error('Delivery init load failed:', e);
        }
        await loadSuggestedRestocks();
    }

    async function loadDeliveryRecords() {
        try {
            const result = await window.api.getDeliveryRecords({ per_page: 100 });
            if (result.ok && result.data?.deliveries) {
                deliveryRecords = result.data.deliveries.map(record => ({
                    id: record.delivery_id,
                    name: record.item_name,
                    uom: record.unit || 'Pc',
                    beginning: record.beginning_inv !== undefined ? parseFloat(record.beginning_inv) : 0,
                    transferIn: record.transfer_in !== undefined ? parseFloat(record.transfer_in) : 0,
                    minStock: record.min_stock !== undefined ? parseFloat(record.min_stock) : 0,
                    rejects: record.rejects !== undefined ? parseFloat(record.rejects) : 0,
                    type: record.item_type || record.item_name,
                    itemType: record.item_type || record.item_name, // For "New Menu" detection
                    category: record.category_name || 'Uncategorized',
                    status: record.status === 'Confirm' ? 'Confirmed' : record.status,
                    date: record.delivery_date,
                    // Keep these fields for sync/lock logic
                    inventory_id: record.inventory_id,
                    inventory_category_id: record.inventory_category_id,
                    is_beginning_inventory: record.is_beginning_inventory === 1 || record.is_beginning_inventory === true
                }));
            }
        } catch (error) {
            console.error('Failed to load delivery records:', error);
            deliveryRecords = [];
        }
    }

    function saveDeliveryRecords() {
        // Now handled by API, just re-render
        renderDeliveryTable();
    }

    // Persist a delivery status change to the API, then refresh stock, alerts,
    // Daily Inventory and Dashboard so MySQL stays the single source of truth.
    async function updateDeliveryStatusViaAPI(id, newStatus, rec) {
        try {
            const payload = { status: newStatus };
            // For Partial: use the inline transferIn/beginning field as the ACTUAL received quantity
            if (newStatus === 'Partial' && rec) {
                if (rec.is_beginning_inventory) {
                    payload.beginning_inv = rec.beginning; // actual received for Beginning Inventory mode
                } else {
                    payload.transfer_in = rec.transferIn; // actual received for Transfer In mode
                }
                payload.rejects = rec.rejects || 0;
            }
            // For Confirmed: send the full ordered quantity (prevents double-addition if already confirmed)
            if (newStatus === 'Confirmed' && rec) {
                if (rec.is_beginning_inventory) {
                    payload.beginning_inv = rec.beginning;
                } else {
                    payload.transfer_in = rec.transferIn;
                }
                payload.rejects = rec.rejects || 0;
            }
            // For Not Delivered (washout): send zero quantities so API reverses any previously added stock
            if (newStatus === 'Not Delivered' && rec) {
                if (rec.is_beginning_inventory) {
                    payload.beginning_inv = 0;
                } else {
                    payload.transfer_in = 0;
                }
                payload.rejects = rec.rejects || 0;
            }
            const result = await window.api.updateDeliveryRecord(id, payload);
            if (result && result.ok) {
                rec.status = newStatus;
                showToast('Delivery marked ' + (newStatus === 'Confirm' ? 'Confirmed' : newStatus));
                renderDeliveryTable();
                // Re-sync everything downstream of stock
                if (window.adminAPI?.loadKitchenInventory) await window.adminAPI.loadKitchenInventory();
                if (window.adminAPI?.loadBeverageInventory) await window.adminAPI.loadBeverageInventory();
                if (window.adminAPI?.loadCakeInventory) await window.adminAPI.loadCakeInventory();
                if (window.adminAPI?.loadStockAlerts) await window.adminAPI.loadStockAlerts();
                if (window.adminAPI?.loadDashboardData) await window.adminAPI.loadDashboardData();
                if (typeof renderDashboard === 'function') renderDashboard();
                window.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
            } else {
                // Surface API errors, including the 409 lock, without changing the row
                showToast(result?.error || 'Failed to update delivery status.', true);
            }
        } catch (error) {
            console.error('Failed to update delivery status:', error);
            showToast(error.message || 'Failed to update delivery status.', true);
        }
    }

    // Relabel the delivery modal quantity field per restock mode:
    // Beginning Inventory for out-of-stock deliveries, Transfer In otherwise
    function updateDeliveryQtyLabel() {
        const qtyLabel = document.querySelector('label[for="delBeginning"]');
        if (!qtyLabel) return;
        const isBeginning = addModal && addModal.dataset.isBeginningInventory === '1';
        qtyLabel.textContent = isBeginning ? 'Beginning Inventory' : 'Quantity';
    }

    function updateDeliveryTypeOptions(category) {
        const datalist = document.getElementById("deliveryTypeList");
        if (!datalist) return;
        datalist.innerHTML = "";
        const types = deliveryCategoriesMap[category] || [];
        types.forEach(typeName => {
            const opt = document.createElement("option");
            opt.value = typeName;
            datalist.appendChild(opt);
        });
    }

    function updateSummaryCounts(filteredList) {
        let conf = 0, notDel = 0, newM = 0, part = 0;
        filteredList.forEach(r => {
            if (r.status === 'Confirmed') conf++;
            else if (r.status === 'Not Delivered') notDel++;
            else if (r.status === 'New Menu') newM++;
            else if (r.status === 'Partial') part++;
        });
        if (countConfirmedEl) countConfirmedEl.textContent = conf;
        if (countNotDeliveredEl) countNotDeliveredEl.textContent = notDel;
        if (countNewMenuEl) countNewMenuEl.textContent = newM;
        if (countPartialEl) countPartialEl.textContent = part;
    }

    // Check if a pending delivery row is locked (item still at 0 stock)
    function isPendingRowLocked(record) {
        const pendingStatuses = ['Not Delivered', 'Partial'];
        if (!pendingStatuses.includes(record.status)) return false;
        if (!record.inventory_id) return false;

        // We need to check live stock - try to find item in adminState inventory arrays
        const allItems = [
            ...(window.adminState?.kitchenItems || []),
            ...(window.adminState?.beverageItems || []),
            ...(window.adminState?.cakeItems || [])
        ];
        const item = allItems.find(i => Number(i.id) === Number(record.inventory_id) || Number(i.item_id) === Number(record.inventory_id));
        if (!item) return false;

        const currentStock = Number(item.ending ?? item.stock_quantity ?? item.quantity ?? 0);
        return currentStock <= 0;
    }

    // Modal-based Edit: Open the Add Delivery modal pre-filled with the record data
    async function openEditDeliveryModal(rec) {
        // REF "Delivery Management" Edit behavior: ⋮ -> Edit turns the row
        // itself into inline inputs (no modal). MySQL-backed via
        // PUT /api/delivery/{id} + PUT /api/inventory/items/{id}.
        if (!rec || !tableBody) return;

        editingRecordId = rec.id;
        renderDeliveryTable();

        // REF: focus + select the Transfer In field of the editing row
        const transferInput = tableBody.querySelector(`.inline-field-transfer-in[data-id="${rec.id}"]`);
        if (transferInput) {
            transferInput.focus();
            transferInput.select();
        }
    }

    function cancelInlineEdit() {
        editingRecordId = null;
        renderDeliveryTable();
    }

    // REF commitInlineEdit: read the row's inline fields, persist them, exit edit mode
    async function commitInlineEdit(recordId) {
        if (!tableBody || String(editingRecordId) !== String(recordId)) return;
        const rec = deliveryRecords.find(item => String(item.id) === String(recordId));
        if (!rec) {
            editingRecordId = null;
            return;
        }

        const nameInput = tableBody.querySelector(`.inline-field-name[data-id="${recordId}"]`);
        const uomSelect = tableBody.querySelector(`.inline-field-uom[data-id="${recordId}"]`);
        const beginningInput = tableBody.querySelector(`.inline-field-beginning[data-id="${recordId}"]`);
        const transferInInput = tableBody.querySelector(`.inline-field-transfer-in[data-id="${recordId}"]`);
        const minStockInput = tableBody.querySelector(`.inline-field-min-stock[data-id="${recordId}"]`);
        const rejectsInput = tableBody.querySelector(`.inline-field-rejects[data-id="${recordId}"]`);

        const nextName = nameInput ? nameInput.value.trim() : rec.name;
        const nextUom = uomSelect ? uomSelect.value : rec.uom;
        const nextBeginning = beginningInput ? Math.max(0, Number(beginningInput.value) || 0) : rec.beginning;
        const nextTransferIn = transferInInput ? Math.max(0, Number(transferInInput.value) || 0) : rec.transferIn;
        const nextMinStock = minStockInput ? Math.max(0, Number(minStockInput.value) || 0) : rec.minStock;
        const nextRejects = rejectsInput ? Math.max(0, Number(rejectsInput.value) || 0) : rec.rejects;

        const prevTransferIn = Number(rec.transferIn) || 0;
        const wasConfirmed = rec.status === 'Confirmed';

        if (!nextName) {
            showToast('Please enter an item name', true);
            return;
        }

        // REF rule: changing TRANSFER IN on a Confirmed row (or lowering it)
        // makes the status Partial on save.
        // For Partial: the transfer_in/beginning field now represents the ACTUAL received quantity
        let nextStatus = rec.status;
        if (nextTransferIn !== prevTransferIn && (wasConfirmed || nextTransferIn < prevTransferIn)) {
            nextStatus = 'Partial';
        }

        const isBeginning = !!rec.is_beginning_inventory;

        // Delivery-record payload (status always re-sent: PUT requires it).
        // Rejects from the row; delivered qty lands in transfer_in (or
        // beginning_inv for Beginning Inventory mode rows).
        const payload = {
            status: nextStatus === 'Confirm' ? 'Confirm' : nextStatus,
            rejects: nextRejects,
            delivery_date: rec.date || currentDateFilter
        };
        if (isBeginning) {
            payload.beginning_inv = nextBeginning;
            payload.transfer_in = nextTransferIn;
        } else {
            payload.transfer_in = nextTransferIn;
            payload.beginning_inv = nextBeginning;
        }

        try {
            const result = await window.api.updateDeliveryRecord(rec.id, payload);
            if (!result || !result.ok) {
                showToast(result?.error || 'Failed to update delivery order', true);
                return;
            }

            // Item-level fields (name, UOM, min stock) live on inventory_items
            if (rec.inventory_id) {
                const itemChanged = nextName !== rec.name
                    || nextUom !== rec.uom
                    || Number(nextMinStock) !== Number(rec.minStock);
                if (itemChanged) {
                    const itemResult = await window.api.updateInventoryItem(rec.inventory_id, {
                        item_name: nextName,
                        unit: nextUom,
                        min_stock: nextMinStock,
                        inventory_category_id: rec.inventory_category_id || undefined
                    });
                    if (!itemResult || !itemResult.ok) {
                        showToast(itemResult?.error || 'Delivery saved, but item update failed', true);
                    }
                }
            }

            // Optimistic local update, then re-sync from server
            rec.name = nextName || rec.name;
            rec.uom = nextUom;
            rec.beginning = nextBeginning;
            rec.transferIn = nextTransferIn;
            rec.minStock = nextMinStock;
            rec.rejects = nextRejects;
            rec.status = nextStatus === 'Confirm' ? 'Confirmed' : nextStatus;

            editingRecordId = null;
            await loadDeliveryRecords();
            renderDeliveryTable();
            await refreshDeliveryDependents();
            showToast('Delivery order updated');
        } catch (error) {
            console.error('Failed to update delivery record:', error);
            showToast(error.message || 'Failed to update delivery order', true);
        }
    }

function renderDeliveryTable() {
    if (!tableBody) return;
    tableBody.innerHTML = '';
    const filtered = deliveryRecords.filter(r => {
        const recName = String(r.name ?? '');
        if (currentSearch && !recName.toLowerCase().includes(currentSearch.toLowerCase())) return false;
        if (currentStatusFilter !== 'All' && r.status !== currentStatusFilter) return false;
        if (currentDateFilter && r.date !== currentDateFilter) return false;
        return true;
    });

    updateSummaryCounts(filtered);

    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: #7f8c8d; padding: 24px;">No delivery records found for this date.</td></tr>`;
        return;
    }

    const categories = ['Kitchen', 'Beverage', 'Cake & Pastry'];
    categories.forEach(cat => {
        const catItems = filtered.filter(r => r.category === cat);
        if (catItems.length > 0) {
            const groupRow = document.createElement('tr');
            groupRow.className = 'category-group-row';
            groupRow.innerHTML = `<td colspan="8">${cat}</td>`;
            tableBody.appendChild(groupRow);

            catItems.forEach(r => {
                const tr = document.createElement('tr');

                if (String(editingRecordId) === String(r.id)) {
                    // REF Edit: the row renders as inline inputs
                    tr.innerHTML = renderEditableRowCells(r);
                } else {
                    const isLocked = isPendingRowLocked(r);
                    if (isLocked) tr.classList.add('delivery-row-locked');

                    const statusBadge = getStatusBadge(r.status);
                    const lockIndicator = isLocked
                        ? `<span class="lock-indicator" title="Locked: item still out of stock"><i class='bx bx-lock-alt'></i></span>`
                        : '';

                    tr.innerHTML = `
                        <td><div class="cell-pill text-left">${escHtml(r.name ?? '')}${lockIndicator}</div></td>
                        <td><div class="cell-pill">${r.uom || '-'}</div></td>
                        <td><div class="cell-pill">${r.beginning ?? 0}</div></td>
                        <td><div class="cell-pill">${r.transferIn ?? 0}</div></td>
                        <td><div class="cell-pill">${r.minStock ?? 0}</div></td>
                        <td><div class="cell-pill">${r.rejects ?? 0}</div></td>
                        <td>${statusBadge}</td>
                        <td>
                            <div class="action-btn-group">
                                ${getToggleButton(r)}
                                ${getMainActionButton(r)}
                                <button class="action-dots-btn" data-id="${r.id}">
                                    <i class='bx bx-dots-vertical-rounded'></i>
                                </button>
                            </div>
                        </td>
                    `;
                }
                tableBody.appendChild(tr);
            });
        }
    });
}

    // REF renderEditableRowCells: inline inputs for the row being edited.
    // Save via the check buttons or Enter; Escape cancels (see listeners).
    function renderEditableRowCells(r) {
        const uomOptsHtml = uomOptions.map(u =>
            `<option value="${u}" ${r.uom === u ? 'selected' : ''}>${u}</option>`
        ).join('');

        return `
            <td>
                <div class="cell-pill text-left is-editing">
                    <input type="text" class="cell-inline-input align-left inline-field-name" data-id="${r.id}" value="${escHtml(r.name ?? '')}" placeholder="Item name">
                </div>
            </td>
            <td>
                <div class="cell-pill is-editing">
                    <select class="cell-inline-select inline-field-uom" data-id="${r.id}">${uomOptsHtml}</select>
                </div>
            </td>
            <td>
                <div class="cell-pill is-editing">
                    <input type="number" min="0" class="cell-inline-input inline-field-beginning" data-id="${r.id}" value="${r.beginning ?? 0}" placeholder="0">
                </div>
            </td>
            <td>
                <div class="cell-pill is-editing">
                    <input type="number" min="0" class="cell-inline-input inline-field-transfer-in" data-id="${r.id}" value="${r.transferIn ?? 0}" placeholder="Transfer in">
                </div>
            </td>
            <td>
                <div class="cell-pill is-editing">
                    <input type="number" min="0" class="cell-inline-input inline-field-min-stock" data-id="${r.id}" value="${r.minStock ?? 0}" placeholder="0">
                </div>
            </td>
            <td>
                <div class="cell-pill is-editing">
                    <input type="number" min="0" class="cell-inline-input inline-field-rejects" data-id="${r.id}" value="${r.rejects ?? 0}" placeholder="0">
                </div>
            </td>
            <td>${getStatusBadge(r.status)}</td>
            <td>
                <div class="action-btn-group">
                    <button class="btn-toggle-status icon-green btn-save-inline" data-id="${r.id}" title="Save Edit">
                        <i class='bx bx-check'></i>
                    </button>
                    <button class="btn-status-action btn-confirm-delivery btn-save-inline" data-id="${r.id}">
                        <i class='bx bx-check'></i> Save Edit
                    </button>
                    <button class="action-dots-btn" data-id="${r.id}">
                        <i class='bx bx-dots-vertical-rounded'></i>
                    </button>
                </div>
            </td>
        `;
    }

    function getStatusBadge(status) {
        if (status === 'Confirmed') return `<span class="delivery-badge badge-confirmed">Confirmed</span>`;
        if (status === 'Not Delivered') return `<span class="delivery-badge badge-not-delivered">Not Delivered</span>`;
        if (status === 'Partial') return `<span class="delivery-badge badge-partial">Partial</span>`;
        if (status === 'New Menu') return `<span class="delivery-badge badge-new-menu">New Menu</span>`;
        return `<span class="delivery-badge">${status}</span>`;
    }

    function getToggleButton(r) {
        const isLocked = isPendingRowLocked(r);
        const disabled = isLocked ? 'disabled' : '';
        const lockTitle = isLocked ? ' title="Locked: item still out of stock"' : '';

        if (r.status === 'Confirmed' || r.status === 'Partial') {
            // × button to mark as Not Delivered (wash out, 0 stock added)
            return `<button class="btn-toggle-status icon-red" data-id="${r.id}" title="Mark Not Delivered"${disabled}${lockTitle}><i class='bx bx-x'></i></button>`;
        } else if (r.status === 'Not Delivered') {
            // Check button to mark as Confirmed (opens confirmation modal)
            return `<button class="btn-toggle-status icon-green" data-id="${r.id}" title="Mark Confirmed"${disabled}${lockTitle}><i class='bx bx-check'></i></button>`;
        } else if (r.status === 'New Menu') {
            // Package icon to view menu
            return `<button class="btn-toggle-status icon-yellow" data-id="${r.id}" title="View Menu"${disabled}${lockTitle}><i class='bx bx-package'></i></button>`;
        }
        return '';
    }

    function getMainActionButton(r) {
        const isLocked = isPendingRowLocked(r);
        const disabled = isLocked ? 'disabled' : '';
        const lockTitle = isLocked ? ' title="Locked: item still out of stock"' : '';

        if (r.status === 'Confirmed' || r.status === 'Partial') {
            // Confirm Delivery button - opens confirmation modal
            return `<button class="btn-status-action btn-confirm-delivery" data-id="${r.id}"${disabled}${lockTitle}><i class='bx bx-check'></i> Confirm Delivery</button>`;
        } else if (r.status === 'Not Delivered') {
            // Not Delivered button - marks as Not Delivered (wash out)
            return `<button class="btn-status-action btn-not-delivered" data-id="${r.id}"${disabled}${lockTitle}><i class='bx bx-x'></i> Not Delivered</button>`;
        } else if (r.status === 'New Menu') {
            // New Menu button - marks as New Menu
            return `<button class="btn-status-action btn-new-menu" data-id="${r.id}"${disabled}${lockTitle}><i class='bx bx-check'></i> New Menu</button>`;
        }
        return '';
    }

    function setupDeliveryListeners() {
        const searchInput = document.getElementById('deliverySearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                currentSearch = e.target.value.trim().toLowerCase();
                renderDeliveryTable();
            });
        }

        const statusFilter = document.getElementById('deliveryStatusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                currentStatusFilter = e.target.value;
                renderDeliveryTable();
            });
        }

        if (dateInput) {
            dateInput.addEventListener('change', (e) => {
                currentDateFilter = e.target.value;
                renderDeliveryTable();
            });
        }

        const openAddBtn = document.getElementById('openAddDeliveryModalBtn');
        if (openAddBtn) {
            openAddBtn.addEventListener('click', () => {
                editingRecordId = null;
                if (addModal) addModal.dataset.isBeginningInventory = '0';
                updateDeliveryQtyLabel();
                document.getElementById('deliveryModalTitle').textContent = 'Add New Menu';
                document.getElementById('editDeliveryId').value = '';
                if (addForm) {
                    addForm.reset();
                    delete addForm.dataset.inventoryId;
                }

                const submitBtn = document.querySelector('#addDeliveryForm button[type="submit"]');
                if (submitBtn) submitBtn.textContent = 'Add';

                document.getElementById('delDate').value = currentDateFilter;
                if (addModal) addModal.classList.remove('hidden');
            });
        }

        const closeAddBtn = document.getElementById('closeAddDeliveryModal');
        if (closeAddBtn) {
            closeAddBtn.addEventListener('click', () => {
                // REF: closing the modal cancels any pending inline edit too
                cancelInlineEdit();
                addModal.classList.add('hidden');
            });
        }

        // ==========================================
        // DELIVERY HISTORY MODAL
        // Opens the history popup, filters records by
        // daily / monthly / yearly view, renders the
        // result rows inside the modal.
        // ==========================================
        const historyModal = document.getElementById('deliveryHistoryModal');
        const openHistoryBtn = document.getElementById('openDeliveryHistoryBtn');
        const closeHistoryBtn = document.getElementById('closeDeliveryHistoryModal');
        const applyHistoryBtn = document.getElementById('applyDeliveryHistoryBtn');
        const historyTypeSelect = document.getElementById('deliveryHistoryTypeSelect');
        const historyDateInput = document.getElementById('deliveryFilterDateInput');
        const historyMonthSelect = document.getElementById('deliveryFilterMonthSelect');
        const historyYearSelect = document.getElementById('deliveryFilterYearSelect');
        const groupDate = document.getElementById('deliveryFilterGroupDate');
        const groupMonth = document.getElementById('deliveryFilterGroupMonth');
        const groupYear = document.getElementById('deliveryFilterGroupYear');

        function syncHistoryFilterGroups() {
            if (!historyTypeSelect) return;
            const type = historyTypeSelect.value;
            if (groupDate) groupDate.classList.toggle('hidden', type !== 'daily');
            if (groupMonth) groupMonth.classList.toggle('hidden', type !== 'monthly');
            if (groupYear) groupYear.classList.toggle('hidden', type !== 'yearly');
        }

        if (historyTypeSelect) {
            historyTypeSelect.addEventListener('change', syncHistoryFilterGroups);
        }

        if (openHistoryBtn && historyModal) {
            openHistoryBtn.addEventListener('click', () => {
                if (historyDateInput) historyDateInput.value = currentDateFilter || localDateStr();
                syncHistoryFilterGroups();
                historyModal.classList.remove('hidden');
            });
        }

        if (closeHistoryBtn && historyModal) {
            closeHistoryBtn.addEventListener('click', () => {
                historyModal.classList.add('hidden');
            });
            historyModal.addEventListener('click', (e) => {
                if (e.target === historyModal) historyModal.classList.add('hidden');
            });
        }

        if (applyHistoryBtn && historyModal) {
            applyHistoryBtn.addEventListener('click', async () => {
                const type = historyTypeSelect ? historyTypeSelect.value : 'daily';
                let fromDate = '';
                let toDate = '';

                if (type === 'daily') {
                    fromDate = toDate = historyDateInput ? historyDateInput.value : currentDateFilter;
                } else if (type === 'monthly') {
                    const year = historyYearSelect ? Number(historyYearSelect.value) : new Date().getFullYear();
                    const month = historyMonthSelect ? Number(historyMonthSelect.value) : new Date().getMonth();
                    const lastDay = new Date(year, month + 1, 0).getDate();
                    fromDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
                    toDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
                } else {
                    const year = historyYearSelect ? Number(historyYearSelect.value) : new Date().getFullYear();
                    fromDate = `${year}-01-01`;
                    toDate = `${year}-12-31`;
                }

                if (!fromDate || !toDate) {
                    showToast('Please choose a valid date', true);
                    return;
                }

                try {
                    const result = await window.api.getDeliveryRecords({ date_from: fromDate, date_to: toDate, per_page: 100 });
                    if (result && result.ok && Array.isArray(result.data?.deliveries)) {
                        const rows = result.data.deliveries;
                        if (rows.length === 0) {
                            showToast('No delivery records found for this period');
                        } else {
                            showToast(`Loaded ${rows.length} delivery record(s) for this period`);
                        }
                        // Load into the main table view (keeps one source of truth)
                        deliveryRecords = rows.map(record => ({
                            id: record.delivery_id,
                            name: record.item_name,
                            uom: record.unit || 'Pc',
                            beginning: record.beginning_inv !== undefined ? parseFloat(record.beginning_inv) : 0,
                            transferIn: record.transfer_in !== undefined ? parseFloat(record.transfer_in) : 0,
                            minStock: record.min_stock !== undefined ? parseFloat(record.min_stock) : 0,
                            rejects: record.rejects !== undefined ? parseFloat(record.rejects) : 0,
                            type: record.item_type || record.item_name,
                            category: record.category_name || 'Uncategorized',
                            status: record.status === 'Confirm' ? 'Confirmed' : record.status,
                            date: record.delivery_date,
                            inventory_id: record.inventory_id,
                            inventory_category_id: record.inventory_category_id,
                            is_beginning_inventory: record.is_beginning_inventory
                        }));
                        currentDateFilter = fromDate;
                        if (dateInput) dateInput.value = fromDate;
                        renderDeliveryTable();
                        historyModal.classList.add('hidden');
                    } else {
                        showToast(result?.error || 'Failed to load delivery history', true);
                    }
                } catch (error) {
                    console.error('Failed to load delivery history:', error);
                    showToast('Failed to load delivery history', true);
                }
            });
        }

        const delCategorySelect = document.getElementById('delCategory');
        if (delCategorySelect) {
            delCategorySelect.addEventListener('change', (e) => {
                updateDeliveryTypeOptions(e.target.value);
            });
        }

        if (addForm) {
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                // REF: Edit runs inline in the table row, so this form is
                // Add-only. Opening + Add always resets to clean Add mode.
                document.getElementById('editDeliveryId').value = '';

                {
                    // Add new mode
                    const name = document.getElementById('delItemName').value.trim();
                    const uom = document.getElementById('delUom').value;
                    const beginning = Number(document.getElementById('delBeginning').value) || 0;
                    const minStock = Number(document.getElementById('delMinStock').value) || 0;
                    const type = document.getElementById('delItemType').value.trim();
                    const category = document.getElementById('delCategory').value.trim();
                    const date = document.getElementById('delDate').value;

                    if (!name) {
                        showToast('Please enter an item name', true);
                        return;
                    }

                    // Need inventory_id - we'd need to look up the inventory item by name
                    let inventoryId = null;
                    try {
                        const itemsResult = await window.api.getInventoryItems({ q: name, per_page: 1 });
                        if (itemsResult.ok && itemsResult.data?.items?.length > 0) {
                            inventoryId = itemsResult.data.items[0].inventory_id;
                        }
                    } catch (e) {
                        console.warn('Could not find inventory item for delivery:', e);
                    }

                    // Determine if this is an Out of Stock item (Beginning Inventory)
                    const isOutOfStockItem = (addModal && addModal.dataset.isBeginningInventory === '1')
                    const payload = {
                        inventory_id: inventoryId || 1,
                        beginning_inv: beginning,
                        transfer_in: isOutOfStockItem ? 0 : beginning,
                        rejects: 0,
                        min_stock: minStock,
                        status: 'New Menu',
                        delivery_date: date || currentDateFilter,
                        is_beginning_inventory: isOutOfStockItem ? 1 : 0
                    };

                    try {
                        const result = await window.api.createDeliveryRecord(payload);
                        if (result && result.ok) {
                            await loadDeliveryRecords();
                            renderDeliveryTable();
                            await loadSuggestedRestocks();
                            addModal.classList.add('hidden');
                            if (addModal) addModal.dataset.isBeginningInventory = '0';
                            updateDeliveryQtyLabel();
                            showToast('Delivery added');
                        } else {
                            showToast('Failed to add delivery', true);
                        }
                    } catch (error) {
                        console.error('Failed to create delivery record:', error);
                        showToast(error.message || 'Failed to add delivery', true);
                    }
                }
            });
        }

        if (tableBody) {
            tableBody.addEventListener('keydown', (e) => {
                // REF: Enter commits the inline edit, Escape cancels it
                const inlineField = e.target.closest('.cell-inline-input, .cell-inline-select');
                if (!inlineField) return;
                const id = inlineField.getAttribute('data-id');
                if (e.key === 'Enter') {
                    e.preventDefault();
                    commitInlineEdit(id);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    cancelInlineEdit();
                }
            });

            tableBody.addEventListener('click', (e) => {
                // REF: Save Edit buttons commit the inline row edit
                const saveInlineBtn = e.target.closest('.btn-save-inline');
                if (saveInlineBtn) {
                    commitInlineEdit(saveInlineBtn.getAttribute('data-id'));
                    return;
                }

                const toggleBtn = e.target.closest('.btn-toggle-status');
                const mainActionBtn = e.target.closest('.btn-status-action');

                if (toggleBtn) {
                    const id = toggleBtn.getAttribute('data-id');
                    // data-id is a string, delivery_id is a number - compare as strings
                    const rec = deliveryRecords.find(item => String(item.id) === String(id));
                    if (!rec) return;

                    // Block UI actions on locked rows
                    if (isPendingRowLocked(rec)) {
                        showToast('Cannot modify: item is still out of stock. Restock first or confirm delivery.');
                        return;
                    }

                    // Toggle button cycles: Confirmed -> Not Delivered -> Partial -> New Menu -> Confirmed
                    let newStatus = rec.status;
                    if (rec.status === 'Confirmed') newStatus = 'Not Delivered';
                    else if (rec.status === 'Not Delivered') newStatus = 'Partial';
                    else if (rec.status === 'Partial') newStatus = 'New Menu';
                    else newStatus = 'Confirmed';

                    // Persist to API so MySQL stock stays in sync
                    if (newStatus !== rec.status) {
                        updateDeliveryStatusViaAPI(id, newStatus, rec);
                    }
                }

                if (mainActionBtn) {
                    const id = mainActionBtn.getAttribute('data-id');
                    const rec = deliveryRecords.find(item => String(item.id) === String(id));
                    if (!rec) return;

                    // Block UI actions on locked rows
                    if (isPendingRowLocked(rec)) {
                        showToast('Cannot modify: item is still out of stock. Restock first or confirm delivery.');
                        return;
                    }

                    // Main action button behavior:
                    // - Confirmed/Partial: Open confirmation modal (user confirms correct/partial)
                    // - Not Delivered: Mark as Not Delivered (wash out, 0 stock added)
                    // - New Menu: Mark as New Menu
                    if (rec.status === 'Confirmed' || rec.status === 'Partial') {
                        // Open confirmation modal for Confirmed/Partial -> Confirmed transition
                        const isPartialMode = rec.status === 'Partial';
                        openConfirmDeliveryModal(id, rec.name, isPartialMode);
                    } else if (rec.status === 'Not Delivered') {
                        // Mark as Not Delivered - wash out with 0 stock added
                        updateDeliveryStatusViaAPI(id, 'Not Delivered', rec);
                    } else if (rec.status === 'New Menu') {
                        // Mark as New Menu (keep as is)
                        updateDeliveryStatusViaAPI(id, 'New Menu', rec);
                    }
                }

                const dotsBtn = e.target.closest('.action-dots-btn');
                if (dotsBtn) {
                    selectedRecordId = dotsBtn.getAttribute('data-id');

                    if (dropdownMenu) {
                        dropdownMenu.classList.remove('hidden');
                        // Fixed positioning (viewport-clamped) so the menu is
                        // never clipped by the scrollable table container.
                        if (typeof placeFloatingMenu === 'function') {
                            placeFloatingMenu(dotsBtn, dropdownMenu);
                        }
                    }
                    e.stopPropagation();
                }
            });
        }

        // close the row dropdown when clicking anywhere else (REF behavior)
        document.addEventListener('click', (e) => {
            if (dropdownMenu && !dropdownMenu.classList.contains('hidden')) {
                if (!e.target.closest('#deliveryDropdownMenu') && !e.target.closest('.action-dots-btn')) {
                    dropdownMenu.classList.add('hidden');
                }
            }
        });

        if (dropdownMenu) {
            const editAction = dropdownMenu.querySelector('.edit-action');
            if (editAction) {
                editAction.addEventListener('click', async () => {
                    // data-id is a string, delivery_id is a number - compare as strings
                    const rec = deliveryRecords.find(item => String(item.id) === String(selectedRecordId));
                    if (rec) {
                        await openEditDeliveryModal(rec);
                    }
                    dropdownMenu.classList.add('hidden');
                });
            }

            const deleteAction = dropdownMenu.querySelector('.delete-action');
            if (deleteAction) {
                deleteAction.addEventListener('click', () => {
                    const rec = deliveryRecords.find(item => String(item.id) === String(selectedRecordId));
                    dropdownMenu.classList.add('hidden');
                    if (!rec) return;
                    openDeleteDeliveryModal(rec.id, rec.name);
                });
            }
        }
    }

    // ==========================================
    // DELIVERY DELETE MODAL (MySQL-backed)
    // Reverses confirmed stock server-side, then
    // refreshes table, KPIs, alerts and Daily Inventory.
    // ==========================================
    let pendingDeleteDeliveryId = null;

    const deleteDeliveryModal = document.getElementById('deleteDeliveryModal');
    const deleteDeliveryModalTitle = document.getElementById('deleteDeliveryModalTitle');
    const deleteDeliveryItemName = document.getElementById('deleteDeliveryItemName');
    const closeDeleteDeliveryModalBtn = document.getElementById('closeDeleteDeliveryModal');
    const cancelDeleteDeliveryBtn = document.getElementById('cancelDeleteDeliveryBtn');
    const confirmDeleteDeliveryBtn = document.getElementById('confirmDeleteDeliveryBtn');

    function openDeleteDeliveryModal(deliveryId, itemName) {
        pendingDeleteDeliveryId = deliveryId;
        if (deleteDeliveryModalTitle) deleteDeliveryModalTitle.textContent = 'Are you sure?';
        if (deleteDeliveryItemName) deleteDeliveryItemName.textContent = itemName || 'this record';
        if (deleteDeliveryModal) deleteDeliveryModal.classList.remove('hidden');
    }

    function closeDeleteDeliveryModal() {
        pendingDeleteDeliveryId = null;
        if (deleteDeliveryModal) deleteDeliveryModal.classList.add('hidden');
    }

    async function refreshDeliveryDependents() {
        await loadSuggestedRestocks();
        if (window.adminAPI?.loadKitchenInventory) await window.adminAPI.loadKitchenInventory();
        if (window.adminAPI?.loadBeverageInventory) await window.adminAPI.loadBeverageInventory();
        if (window.adminAPI?.loadCakeInventory) await window.adminAPI.loadCakeInventory();
        if (window.adminAPI?.loadStockAlerts) await window.adminAPI.loadStockAlerts();
        if (window.adminAPI?.loadDashboardData) await window.adminAPI.loadDashboardData();
        if (typeof renderDashboard === 'function') renderDashboard();
        window.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
    }

    async function confirmDeleteDelivery() {
        if (pendingDeleteDeliveryId === null) return;
        const id = pendingDeleteDeliveryId;
        confirmDeleteDeliveryBtn.disabled = true;
        try {
            const result = await window.api.deleteDeliveryRecord(id);
            if (result && result.ok) {
                closeDeleteDeliveryModal();
                await loadDeliveryRecords();
                renderDeliveryTable();
                await refreshDeliveryDependents();
                showToast('Delivery order deleted');
            } else {
                showToast(result?.error || 'Failed to delete delivery order', true);
            }
        } catch (error) {
            console.error('Failed to delete delivery record:', error);
            showToast(error.message || 'Failed to delete delivery order', true);
        } finally {
            confirmDeleteDeliveryBtn.disabled = false;
        }
    }

    if (closeDeleteDeliveryModalBtn) {
        closeDeleteDeliveryModalBtn.addEventListener('click', closeDeleteDeliveryModal);
    }
    if (cancelDeleteDeliveryBtn) {
        cancelDeleteDeliveryBtn.addEventListener('click', closeDeleteDeliveryModal);
    }
    if (deleteDeliveryModal) {
        deleteDeliveryModal.addEventListener('click', (e) => {
            if (e.target === deleteDeliveryModal) closeDeleteDeliveryModal();
        });
    }
    if (confirmDeleteDeliveryBtn) {
        confirmDeleteDeliveryBtn.addEventListener('click', confirmDeleteDelivery);
    }

    // ==========================================
    // DELIVERY CONFIRM MODAL (Confirm / Partial)
    // Opens when clicking Confirm Delivery on Not Delivered/Partial rows
    // ==========================================
    let pendingConfirmDeliveryId = null;
    let pendingConfirmDeliveryIsPartial = false;

    const confirmDeliveryModal = document.getElementById('confirmDeliveryModal');
    const confirmDeliveryModalTitle = document.getElementById('confirmDeliveryModalTitle');
    const confirmDeliveryItemName = document.getElementById('confirmDeliveryItemName');
    const closeConfirmDeliveryModalBtn = document.getElementById('closeConfirmDeliveryModal');
    const cancelConfirmDeliveryBtn = document.getElementById('cancelConfirmDeliveryBtn');
    const btnConfirmCorrect = document.getElementById('btnConfirmCorrect');
    const btnConfirmPartial = document.getElementById('btnConfirmPartial');

    function openConfirmDeliveryModal(deliveryId, itemName, isPartialMode = false) {
        pendingConfirmDeliveryId = deliveryId;
        pendingConfirmDeliveryIsPartial = isPartialMode;
        if (confirmDeliveryModalTitle) confirmDeliveryModalTitle.textContent = isPartialMode ? 'Confirm Partial Delivery' : 'Confirm Delivery';
        if (confirmDeliveryItemName) confirmDeliveryItemName.textContent = itemName || 'this item';
        // Show/hide partial button based on whether we're confirming from Not Delivered or Partial
        if (btnConfirmPartial) {
            btnConfirmPartial.style.display = isPartialMode ? 'flex' : 'flex'; // Always show for now
        }
        if (confirmDeliveryModal) confirmDeliveryModal.classList.remove('hidden');
    }

    function closeConfirmDeliveryModal() {
        pendingConfirmDeliveryId = null;
        pendingConfirmDeliveryIsPartial = false;
        if (confirmDeliveryModal) confirmDeliveryModal.classList.add('hidden');
    }

    async function handleConfirmDelivery(correct) {
        if (pendingConfirmDeliveryId === null) return;
        const id = pendingConfirmDeliveryId;
        const isPartial = pendingConfirmDeliveryIsPartial;
        const rec = deliveryRecords.find(item => String(item.id) === String(id));
        if (!rec) return;

        closeConfirmDeliveryModal();

        try {
            // For "Yes, Correct": mark Confirmed and add full ordered quantity to stock
            // For "No, Mark as Partial": add ONLY the actual received quantity to stock, washout remainder
            const newStatus = correct ? 'Confirmed' : 'Partial';

            const rejects = rec.rejects || 0;
            let payload = { status: newStatus, rejects: rejects };

            if (newStatus === 'Confirmed') {
                // Confirmed: use full ordered quantity
                if (rec.is_beginning_inventory) {
                    payload.beginning_inv = rec.beginning;
                } else {
                    payload.transfer_in = rec.transferIn;
                }
            } else {
                // Partial: use the inline field as ACTUAL received quantity
                if (rec.is_beginning_inventory) {
                    payload.beginning_inv = rec.beginning;
                } else {
                    payload.transfer_in = rec.transferIn;
                }
            }

            const result = await window.api.updateDeliveryRecord(id, payload);
            if (result && result.ok) {
                rec.status = newStatus;

                // If "New Menu" item is confirmed, add it to Menu table with is_active = 0
                if (correct && rec.itemType === 'New Menu' && rec.inventory_id) {
                    await addNewMenuToMenuTable(rec);
                }

                showToast('Delivery marked ' + (newStatus === 'Confirm' ? 'Confirmed' : newStatus));
                renderDeliveryTable();

                // Re-sync everything downstream of stock
                if (window.adminAPI?.loadKitchenInventory) await window.adminAPI.loadKitchenInventory();
                if (window.adminAPI?.loadBeverageInventory) await window.adminAPI.loadBeverageInventory();
                if (window.adminAPI?.loadCakeInventory) await window.adminAPI.loadCakeInventory();
                if (window.adminAPI?.loadStockAlerts) await window.adminAPI.loadStockAlerts();
                if (window.adminAPI?.loadDashboardData) await window.adminAPI.loadDashboardData();
                if (typeof renderDashboard === 'function') renderDashboard();
                window.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));
            } else {
                showToast(result?.error || 'Failed to update delivery status.', true);
            }
        } catch (error) {
            console.error('Failed to confirm delivery:', error);
            showToast(error.message || 'Failed to confirm delivery.', true);
        }
    }

    async function addNewMenuToMenuTable(rec) {
        try {
            // Get the category ID - map inventory category to menu category
            let categoryId = rec.inventory_category_id;
            if (!categoryId) {
                // Default to Kitchen category (category_id = 1)
                categoryId = 1;
            }

            // Insert into menu_items with is_active = 0 (Unavailable) via API
            const result = await window.api.createMenuItem({
                category_id: categoryId,
                item_name: rec.name,
                description: '',
                price: 0,
                is_active: 0,
                stock_quantity: rec.minStock || 0
            });

            if (result && result.ok) {
                showToast('New Menu added to Menu tab as Unavailable');
                // Refresh menu items
                if (window.adminAPI?.loadMenuItems) {
                    await window.adminAPI.loadMenuItems();
                }
            }
        } catch (error) {
            console.error('Failed to add New Menu to Menu table:', error);
        }
    }

    if (closeConfirmDeliveryModalBtn) {
        closeConfirmDeliveryModalBtn.addEventListener('click', closeConfirmDeliveryModal);
    }
    if (cancelConfirmDeliveryBtn) {
        cancelConfirmDeliveryBtn.addEventListener('click', closeConfirmDeliveryModal);
    }
    if (confirmDeliveryModal) {
        confirmDeliveryModal.addEventListener('click', (e) => {
            if (e.target === confirmDeliveryModal) closeConfirmDeliveryModal();
        });
    }
    if (btnConfirmCorrect) {
        btnConfirmCorrect.addEventListener('click', () => handleConfirmDelivery(true));
    }
    if (btnConfirmPartial) {
        btnConfirmPartial.addEventListener('click', () => handleConfirmDelivery(false));
    }

    initDeliveryModule();

    // REFRESH ON TAB OPEN - listen for page shown event
    document.addEventListener("admin:page-shown", function (event) {
        if (event.detail && event.detail.page === "delivery-management") {
            // First ensure inventory and stock alerts are loaded so auto-create works
            if (window.adminAPI && window.adminAPI.loadKitchenInventory && window.adminAPI.loadBeverageInventory && window.adminAPI.loadCakeInventory && window.adminAPI.loadStockAlerts) {
                Promise.all([
                    window.adminAPI.loadKitchenInventory(),
                    window.adminAPI.loadBeverageInventory(),
                    window.adminAPI.loadCakeInventory(),
                    window.adminAPI.loadStockAlerts()
                ]).then(async () => {
                    // Auto-create delivery records for Out-of-Stock items
                    await autoCreateOutOfStockDeliveryRecords();
                    // Reload and render
                    await loadDeliveryRecords();
                    renderDeliveryTable();
                    await loadSuggestedRestocks();
                });
            } else {
                // Fallback: just reload and render
                loadDeliveryRecords().then(() => {
                    renderDeliveryTable();
                    loadSuggestedRestocks();
                });
            }
        }
    });

    // Auto-create delivery records for items with 0 stock
    async function autoCreateOutOfStockDeliveryRecords() {
        try {
            // Get all inventory items across categories
            const allItems = [
                ...(window.adminState?.kitchenItems || []),
                ...(window.adminState?.beverageItems || []),
                ...(window.adminState?.cakeItems || [])
            ];

            // Find items with 0 or negative stock that don't already have a pending delivery
            const outOfStockItems = allItems.filter(item => {
                const currentStock = Number(item.ending ?? item.stock_quantity ?? item.quantity ?? 0);
                if (currentStock > 0) return false;

                // Check if there's already a pending delivery for this item
                const hasPending = deliveryRecords.some(dr =>
                    (dr.inventory_id && Number(dr.inventory_id) === Number(item.id || item.item_id)) &&
                    ['Not Delivered', 'Partial', 'New Menu'].includes(dr.status)
                );
                return !hasPending;
            });

            // Create delivery records for each out-of-stock item
            for (const item of outOfStockItems) {
                const inventoryId = item.id || item.item_id;
                if (!inventoryId) continue;

                const minStock = Number(item.min_stock || item.minimum || 0);
                const suggestedQty = minStock > 0 ? minStock * 2 : 10;

                const payload = {
                    inventory_id: inventoryId,
                    beginning_inv: suggestedQty,
                    transfer_in: 0,
                    rejects: 0,
                    min_stock: minStock,
                    status: 'Not Delivered',
                    delivery_date: localDateStr(),
                    is_beginning_inventory: 1
                };

                try {
                    const result = await window.api.createDeliveryRecord(payload);
                    if (result && result.ok) {
                        console.debug(`Auto-created Beginning Inventory delivery for inventory_id ${inventoryId}`);
                    }
                } catch (e) {
                    console.warn('Failed to auto-create delivery for', inventoryId, e);
                }
            }

            // Reload delivery records after auto-creation
            await loadDeliveryRecords();
            renderDeliveryTable();

        } catch (error) {
            console.error('Failed to auto-create out-of-stock delivery records:', error);
        }
    }

    // Expose for cross-module refresh (admin-api.js)
    window.loadDeliveryRecords = loadDeliveryRecords;
    window.renderDeliveryTable = renderDeliveryTable;
});

// ==========================================
// MENU MANAGEMENT MODULE
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    let activeSection = "Kitchen";
    let activeCategoryFilter = "All";
    let searchQuery = "";

    const availableGrid = document.getElementById("availableGrid");
    const unavailableGrid = document.getElementById("unavailableGrid");
    const categoryPillsContainer = document.getElementById("categoryPillsContainer");
    const addMenuModal = document.getElementById("addMenuModal");
    const openAddMenuModalBtn = document.getElementById("openAddMenuModalBtn");
    const closeAddMenuModal = document.getElementById("closeAddMenuModal");
    const addMenuForm = document.getElementById("addMenuForm");
    const menuSearchInput = document.getElementById("menuSearchInput");
    const menuItemTypeSelect = document.getElementById("menuItemType");

    const activeCategoryDropdownBtn = document.getElementById("activeCategoryDropdownBtn");
    const currentCategoryLabel = document.getElementById("currentCategoryLabel");
    const categoryDropdownMenu = document.getElementById("categoryDropdownMenu");

    const categoriesMap = {
        "Kitchen": ["All", "Burgers & Sandwiches", "Rice Meals", "Pasta", "Appetizers", "Soup & Salad"],
        "Cake & Pastry": ["All", "Cakes", "Pastries", "Breads"],
        "Beverage": ["All", "Coffee Based", "Non-Coffee Based", "Others"]
    };

    function getCategoryIdFromName(categoryName) {
        const categoryMap = {
            'Kitchen': 3,
            'Beverage': 2,
            'Cake & Pastry': 1,
            'Cakes': 1,
            'Pastries': 1,
            'Breads': 1,
            'Coffee Based': 2,
            'Non-Coffee Based': 2,
            'Others': 2,
            'Burgers & Sandwiches': 3,
            'Rice Meals': 3,
            'Pasta': 3,
            'Appetizers': 3,
            'Soup & Salad': 3
        };
        return categoryMap[categoryName] || 3;
    }

    function getMenuItems() {
        return window.adminAPI?.getState().menuItems || [];
    }

    function initMenuModule() {
        if (!availableGrid) return;
        renderCategoryPills();
        renderMenuCards();
        setupMenuListeners();
    }

    function updateModalTypeOptions(section) {
        if (!menuItemTypeSelect) return;
        menuItemTypeSelect.innerHTML = "";
        const types = categoriesMap[section] || [];
        types.filter(t => t !== "All").forEach(typeName => {
            const opt = document.createElement("option");
            opt.value = typeName;
            opt.textContent = typeName;
            menuItemTypeSelect.appendChild(opt);
        });
    }

    function renderCategoryPills() {
        if (!categoryPillsContainer) return;
        categoryPillsContainer.innerHTML = "";
        const cats = categoriesMap[activeSection] || ["All"];

        cats.forEach(cat => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `pill-btn ${activeCategoryFilter === cat ? "active" : ""}`;
            btn.textContent = cat;
            btn.addEventListener("click", () => {
                activeCategoryFilter = cat;
                renderCategoryPills();
                renderMenuCards();
            });
            categoryPillsContainer.appendChild(btn);
        });
    }

    // Helper to normalize sub-category names for matching
    function normalizeSubCategory(str) {
        return (str || '')
            .toLowerCase()
            .replace(/[-_]/g, ' ')  // normalize hyphens/underscores (Coffee-Based -> coffee based)
            .replace(/\s+/g, ' ')   // normalize whitespace
            .replace(/&/g, 'and')   // normalize & to and
            .replace(/s\b/g, '')    // remove trailing s (burgers -> burger, pastries -> pastrie)
            .trim();
    }

    function renderMenuCards() {
        if (!availableGrid || !unavailableGrid) return;
        availableGrid.innerHTML = "";
        unavailableGrid.innerHTML = "";

        const menuItems = getMenuItems();
        const normalizedFilter = normalizeSubCategory(activeCategoryFilter);

        const filtered = menuItems.filter(item => {
            if (item.category !== activeSection) return false;
            if (activeCategoryFilter !== "All") {
                const itemType = normalizeSubCategory(item.type);
                if (itemType !== normalizedFilter) return false;
            }
            if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
            return true;
        });

        let availableCount = 0;
        let unavailableCount = 0;

        filtered.forEach(item => {
            const card = document.createElement("div");
            card.className = "menu-card";
            card.innerHTML = `
                <div class="menu-card-header">
                    <button type="button" class="action-dots-btn three-dots-btn" data-id="${item.id}" aria-label="Actions">
                        <i class='bx bx-dots-horizontal-rounded'></i>
                    </button>
                    <div class="action-dropdown-menu hidden">
                        <button type="button" class="action-edit-btn" data-id="${item.id}">
                            <i class='bx bx-pencil'></i> Edit
                        </button>
                        <button type="button" class="action-delete-btn" data-id="${item.id}">
                            <i class='bx bx-trash'></i> Delete
                        </button>
                    </div>
                    <span class="status-tag ${item.available ? 'available' : 'unavailable'}">${item.available ? 'Available' : 'Unavailable'}</span>
                </div>
                <div class="menu-card-body">
                    <h4>${item.name}</h4>
                    <div class="price">\u20B1${Number(item.price).toFixed(2)}</div>
                </div>
                <div class="menu-card-footer">
                    <label class="switch">
                        <input type="checkbox" class="status-toggle" data-id="${item.id}" ${item.available ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
            `;

            if (item.available) {
                availableGrid.appendChild(card);
                availableCount++;
            } else {
                unavailableGrid.appendChild(card);
                unavailableCount++;
            }
        });

        if (availableCount === 0) {
            availableGrid.innerHTML = `<p style="color: #7f8c8d; font-size: 13px;">No available items found.</p>`;
        }
        if (unavailableCount === 0) {
            unavailableGrid.innerHTML = `<p style="color: #7f8c8d; font-size: 13px;">No unavailable items found.</p>`;
        }
    }

    function setupMenuListeners() {
        if (activeCategoryDropdownBtn && categoryDropdownMenu) {
            activeCategoryDropdownBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                categoryDropdownMenu.classList.toggle("hidden");
            });

            document.querySelectorAll("#menuPage .dropdown-item, .dropdown-main-link").forEach(item => {
                const sectionAttr = item.getAttribute("data-section");
                if (!sectionAttr) return;

                item.addEventListener("click", (e) => {
                    document.querySelectorAll("#menuPage .dropdown-item").forEach(i => i.classList.remove("active"));
                    const target = e.currentTarget;
                    target.classList.add("active");

                    activeSection = target.getAttribute("data-section");
                    if (currentCategoryLabel) currentCategoryLabel.textContent = activeSection;
                    activeCategoryFilter = "All";

                    const catInput = document.getElementById("menuItemCategory");
                    if (catInput) catInput.value = activeSection;

                    renderCategoryPills();
                    renderMenuCards();
                    categoryDropdownMenu.classList.add("hidden");
                });
            });
        }

        if (menuSearchInput) {
            menuSearchInput.addEventListener("input", (e) => {
                searchQuery = e.target.value.trim();
                renderMenuCards();
            });
        }

        if (openAddMenuModalBtn) {
            openAddMenuModalBtn.addEventListener("click", () => {
                document.getElementById("menuModalTitle").textContent = "Add New Menu";
                document.getElementById("editMenuId").value = "";
                addMenuForm.reset();

                const submitBtn = document.querySelector('#addMenuForm button[type="submit"]');
                if (submitBtn) submitBtn.textContent = 'Add';

                document.getElementById("menuItemCategory").value = activeSection;
                updateModalTypeOptions(activeSection);
                addMenuModal.classList.remove("hidden");
            });
        }

        if (closeAddMenuModal) {
            closeAddMenuModal.addEventListener("click", () => {
                addMenuModal.classList.add("hidden");
            });
        }

        document.addEventListener("change", async (e) => {
            if (e.target.classList.contains("status-toggle")) {
                const id = Number(e.target.getAttribute("data-id"));
                const menuItems = getMenuItems();
                const item = menuItems.find(i => i.id === id);
                if (item) {
                    const newStatus = e.target.checked;
                    const success = await window.adminAPI.updateMenuItem(id, {
                        name: item.name,
                        categoryId: getCategoryIdFromName(item.category),
                        price: item.price,
                        description: item.description || '',
                        available: newStatus
                    });
                    if (success) {
                        // Reload from API and re-render
                        await window.adminAPI.loadMenuItems();
                        renderMenuCards();
                    } else {
                        // Revert checkbox on failure
                        e.target.checked = !newStatus;
                        showToast('Failed to update menu item status');
                    }
                }
            }
        });

        if (addMenuForm) {
            addMenuForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const id = document.getElementById("editMenuId").value;
                const name = document.getElementById("menuItemName").value;
                const type = document.getElementById("menuItemType").value;
                const category = document.getElementById("menuItemCategory").value;
                const price = document.getElementById("menuItemPrice").value;

                const categoryId = getCategoryIdFromName(category);

                let success = false;
                if (id) {
                    // Update existing — keep the sub-category (description) so pills keep working
                    success = await window.adminAPI.updateMenuItem(id, {
                        name,
                        categoryId,
                        price: parseFloat(price),
                        description: type,
                        available: true
                    });
                } else {
                    // Create new
                    success = await window.adminAPI.createMenuItem({
                        name,
                        categoryId,
                        price: parseFloat(price),
                        description: type,
                        available: true
                    });
                }

                if (success) {
                    renderMenuCards();
                    addMenuModal.classList.add("hidden");
                    showToast(id ? 'Menu item updated' : 'Menu item added');
                } else {
                    showToast('Failed to save menu item');
                }
            });
        }

        const handleMenuGridClick = async (e) => {
            const dotsBtn = e.target.closest('.action-dots-btn');
            const editBtn = e.target.closest('.action-edit-btn');
            const deleteBtn = e.target.closest('.action-delete-btn');

            if (dotsBtn) {
                const dropdown = dotsBtn.nextElementSibling;
                const rect = dotsBtn.getBoundingClientRect();

                document.querySelectorAll('.menu-card .action-dropdown-menu').forEach(menu => {
                    if (menu !== dropdown) {
                        menu.classList.add('hidden');
                        menu.classList.remove('show');
                    }
                });

                if (dropdown) {
                    const isHidden = dropdown.classList.contains('hidden');
                    if (isHidden) {
                        dropdown.style.position = 'fixed';
                        dropdown.style.top = `${rect.bottom + 4}px`;
                        dropdown.style.left = `${rect.left}px`;
                        dropdown.classList.remove('hidden');
                        dropdown.classList.add('show');
                    } else {
                        dropdown.classList.add('hidden');
                        dropdown.classList.remove('show');
                    }
                }
                e.stopPropagation();
                return;
            }

            if (editBtn) {
                const id = Number(editBtn.getAttribute('data-id'));
                const menuItems = getMenuItems();
                const item = menuItems.find(i => Number(i.id) === id);
                if (item) {
                    document.getElementById("menuModalTitle").textContent = "Edit Menu Item";
                    
                    const submitBtn = document.querySelector('#addMenuForm button[type="submit"]');
                    if (submitBtn) submitBtn.textContent = 'Save Changes';

                    document.getElementById("editMenuId").value = item.id;
                    document.getElementById("menuItemName").value = item.name;
                    document.getElementById("menuItemType").value = item.type;
                    document.getElementById("menuItemCategory").value = item.category;
                    document.getElementById("menuItemPrice").value = String(item.price ?? '').replace('\u20B1', '');
                    updateModalTypeOptions(item.category);
                    addMenuModal.classList.remove("hidden");
                }
                const dropdown = editBtn.closest('.action-dropdown-menu');
                if (dropdown) {
                    dropdown.classList.add('hidden');
                    dropdown.classList.remove('show');
                }
                e.stopPropagation();
                return;
            }

            if (deleteBtn) {
                const id = Number(deleteBtn.getAttribute('data-id'));
                // Close the card dropdown so it doesn't linger behind the modal
                const cardDropdown = deleteBtn.closest('.action-dropdown-menu');
                if (cardDropdown) {
                    cardDropdown.classList.add('hidden');
                    cardDropdown.classList.remove('show');
                }
                const menuItems = getMenuItems();
                const item = menuItems.find(i => Number(i.id) === id);
                if (item) {
                    // Open styled delete modal
                    const deleteMenuModal = document.getElementById('deleteMenuModal');
                    const deleteMenuModalTitle = document.getElementById('deleteMenuModalTitle');
                    const cancelDeleteMenuBtn = document.getElementById('cancelDeleteMenuBtn');
                    const confirmDeleteMenuBtn = document.getElementById('confirmDeleteMenuBtn');

                    if (deleteMenuModalTitle) {
                        deleteMenuModalTitle.textContent = `Are you sure?`;
                    }
                    if (deleteMenuModal) {
                        deleteMenuModal.classList.remove('hidden');
                    }

                    // Store the item ID for confirmation
                    deleteMenuModal.dataset.pendingDeleteId = id;

                    // Handle cancel
                    const handleCancel = () => {
                        if (deleteMenuModal) {
                            deleteMenuModal.classList.add('hidden');
                            delete deleteMenuModal.dataset.pendingDeleteId;
                        }
                        cancelDeleteMenuBtn?.removeEventListener('click', handleCancel);
                        confirmDeleteMenuBtn?.removeEventListener('click', handleConfirm);
                        deleteMenuModal?.removeEventListener('click', handleOverlayClick);
                    };

                    // Handle confirm
                    const handleConfirm = async () => {
                        const pendingId = Number(deleteMenuModal.dataset.pendingDeleteId);
                        if (pendingId) {
                            const success = await window.adminAPI.deleteMenuItem(pendingId);
                            if (success) {
                                renderMenuCards();
                                showToast('Menu item deleted');
                            } else {
                                showToast('Failed to delete menu item');
                            }
                        }
                        if (deleteMenuModal) {
                            deleteMenuModal.classList.add('hidden');
                            delete deleteMenuModal.dataset.pendingDeleteId;
                        }
                        cancelDeleteMenuBtn?.removeEventListener('click', handleCancel);
                        confirmDeleteMenuBtn?.removeEventListener('click', handleConfirm);
                        deleteMenuModal?.removeEventListener('click', handleOverlayClick);
                    };

                    // Handle overlay click
                    const handleOverlayClick = (e) => {
                        if (e.target === deleteMenuModal) {
                            handleCancel();
                        }
                    };

                    if (cancelDeleteMenuBtn) {
                        cancelDeleteMenuBtn.addEventListener('click', handleCancel);
                    }
                    if (confirmDeleteMenuBtn) {
                        confirmDeleteMenuBtn.addEventListener('click', handleConfirm);
                    }
                    if (deleteMenuModal) {
                        deleteMenuModal.addEventListener('click', handleOverlayClick);
                    }
                }
                e.stopPropagation();
                return;
            }
        };

        if (availableGrid) availableGrid.addEventListener('click', handleMenuGridClick);
        if (unavailableGrid) unavailableGrid.addEventListener('click', handleMenuGridClick);

        document.addEventListener('click', () => {
            document.querySelectorAll('.menu-card .action-dropdown-menu').forEach(menu => {
                menu.classList.add('hidden');
                menu.classList.remove('show');
            });
        });
    }

    initMenuModule();

    // Export for cross-module refresh (admin-api.js delete flow)
    window.renderMenuCards = renderMenuCards;
});

// ==========================================
// RESPONSIVE THREE-DOT MENU POSITIONING
// Fixed positioning so the dropdown is never clipped
// by scrollable table wrappers, and stays on screen.
// ==========================================
const FLOATING_MENU_SELECTOR =
    ".action-dropdown-menu, .waste-dropdown-menu, .delivery-dropdown-menu, .inventory-action-menu, #menuDropdownMenu";

function placeFloatingMenu(button, menu) {
    if (!button || !menu) return;

    const margin = 8;
    const gap = 4;
    const set = (prop, value) => menu.style.setProperty(prop, value, "important");

    set("position", "fixed");
    set("right", "auto");
    set("bottom", "auto");
    set("top", "0px");
    set("left", "0px");

    // measure while the menu is visible
    const b = button.getBoundingClientRect();
    const m = menu.getBoundingClientRect();

    let left = b.right - m.width;
    left = Math.max(margin, Math.min(left, window.innerWidth - m.width - margin));

    let top = b.bottom + gap;
    if (top + m.height > window.innerHeight - margin) {
        top = Math.max(margin, b.top - m.height - gap); // open upward
    }

    set("left", `${left}px`);
    set("top", `${top}px`);
}

function closeAllFloatingMenus() {
    document.querySelectorAll(FLOATING_MENU_SELECTOR).forEach(menu => {
        if (menu.classList.contains("inventory-action-menu")) {
            menu.classList.remove("show");
        } else if (menu.classList.contains("show") || !menu.classList.contains("hidden")) {
            menu.classList.remove("show");
            menu.classList.add("hidden");
        }
    });
}

// The fixed menu does not follow the button on scroll/resize, so close it
window.addEventListener("resize", closeAllFloatingMenus);
window.addEventListener("scroll", e => {
    if (e.target && e.target.closest && e.target.closest(FLOATING_MENU_SELECTOR)) return;
    closeAllFloatingMenus();
}, true);

// ==========================================
// UNIFIED GLOBAL THREE-DOT DROPDOWN HANDLER
// ==========================================
document.addEventListener("click", e => {
    const threeDotsBtn = e.target.closest(".three-dots-btn, .action-dots-btn");
    const activeDropdown = e.target.closest(".action-dropdown-menu, .waste-dropdown-menu, .delivery-dropdown-menu");

    if (activeDropdown) return;

    document.querySelectorAll(".action-dropdown-menu, .waste-dropdown-menu, .delivery-dropdown-menu").forEach(menu => {
        menu.classList.remove("show");
        menu.classList.add("hidden");
    });

    if (threeDotsBtn) {
        // NOTE: #menuPage dots are handled by the menu module own
        // handleMenuGridClick (per-card .action-dropdown-menu with wired
        // Edit/Delete actions). This global handler must not hijack them,
        // otherwise the dead #menuDropdownMenu opens and Delete never fires.

        const dropdown = threeDotsBtn.nextElementSibling;
        if (dropdown && (dropdown.classList.contains("action-dropdown-menu") || dropdown.classList.contains("waste-dropdown-menu") || dropdown.classList.contains("delivery-dropdown-menu"))) {
            dropdown.classList.add("show");
            dropdown.classList.remove("hidden");
            placeFloatingMenu(threeDotsBtn, dropdown);
            e.stopPropagation();
        }
    }
});

// ==========================================
// NOTIFICATIONS TOGGLE & DYNAMIC DATA SCRIPT
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const notificationBtn = document.getElementById('notificationBtn');
    const notificationDropdown = document.getElementById('notificationDropdown');
    const notificationBadge = document.getElementById('notificationBadge');
    const markAllReadBtn = document.getElementById('markAllReadBtn');
    const notificationList = document.getElementById('notificationList');

    // LIVE stock alerts loaded from inventory stock alerts API
    let stockAlerts = [];

    async function loadLiveStockAlerts() {
        try {
            const result = await window.api.getStockAlerts();
            if (result.ok && result.data?.stock_alerts) {
                stockAlerts = result.data.stock_alerts
                    .filter(alert => alert.status === 'out_of_stock' || alert.status === 'low_stock')
                    .map((alert, index) => ({
                        id: index + 1,
                        itemName: alert.item_name,
                        status: alert.status === 'out_of_stock' ? 'Out of Stock' : 'Low-stock',
                        currentStock: parseFloat(alert.current_qty || 0),
                        time: alert.category || 'Inventory',
                        isRead: false
                    }));
            }
        } catch (error) {
            console.error('Failed to load stock alerts for notifications:', error);
            stockAlerts = [];
        }
        renderNotifications();
    }

    function renderNotifications() {
        if (!notificationList) return;

        const unreadAlerts = stockAlerts.filter(alert => !alert.isRead);

        if (notificationBadge) {
            if (unreadAlerts.length > 0) {
                notificationBadge.textContent = unreadAlerts.length;
                notificationBadge.classList.remove('hidden');
            } else {
                notificationBadge.classList.add('hidden');
            }
        }

        if (stockAlerts.length === 0) {
            notificationList.innerHTML = `<div class="no-notifications">Walang stock alerts.</div>`;
            return;
        }

        notificationList.innerHTML = stockAlerts.map(alert => `
            <div class="notification-item ${alert.isRead ? '' : 'unread'}" data-id="${alert.id}">
                <div class="notification-icon stock">
                    <i class='bx bx-package'></i>
                </div>
                <div class="notification-content">
                    <p class="notification-text">
                        <strong>${escapeHTML(alert.itemName)}</strong> <span style="color: #dc4545; font-weight: 600;">${alert.status}</span>.
                        <span style="color: #8c9893;">(${alert.currentStock} ${alert.unit || 'pcs'})</span>
                    </p>
                    <span class="notification-time">${escapeHTML(alert.time)}</span>
                </div>
            </div>
        `).join('');
    }

    if (notificationBtn && notificationDropdown) {
        notificationBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notificationDropdown.classList.toggle('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.notification-container')) {
                notificationDropdown.classList.add('hidden');
            }
        });
    }

    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', () => {
            stockAlerts.forEach(alert => alert.isRead = true);
            renderNotifications();
        });
    }

    // click a notification -> open the Stock Alerts page (REF behavior)
    if (notificationList) {
        notificationList.addEventListener('click', (e) => {
            const item = e.target.closest('.notification-item');
            if (!item) return;

            const id = Number(item.dataset.id);
            const alert = stockAlerts.find(a => a.id === id);
            if (alert) alert.isRead = true;
            renderNotifications();

            if (notificationDropdown) notificationDropdown.classList.add('hidden');
            const link = document.querySelector('.nav-link[data-page="stock-alerts"]');
            if (link) link.click();
        });
    }

    // stay in sync: refresh alerts whenever the Stock Alerts data reloads
    window.addEventListener('stockalerts:changed', () => {
        stockAlerts.forEach(alert => alert.isRead = false);
        loadLiveStockAlerts();
    });

    // refresh when the bell dropdown is opened (REF behavior)
    if (notificationBtn && notificationDropdown) {
        notificationBtn.addEventListener('click', () => {
            if (!notificationDropdown.classList.contains('hidden')) {
                loadLiveStockAlerts();
            }
        });
    }

    loadLiveStockAlerts();
});

// ==========================================
// DASHBOARD RENDERING
// ==========================================
function renderDashboard() {
    const dashboard = window.adminAPI?.getState().dashboard;
    if (!dashboard) return;

    const summary = dashboard.summary || {};
    const lowStockItems = dashboard.low_stock_items || [];
    const recentOrders = dashboard.recent_orders || [];
    const topItems = dashboard.top_items || [];
    const paymentBreakdown = dashboard.payment_breakdown || [];
    const salesByDay = dashboard.sales_by_day || [];
    const todayItemUsage = dashboard.today_item_usage || [];

    // Update summary cards
    const todaySales = parseFloat(summary.today_sales || 0);
    const yesterdaySales = parseFloat(summary.yesterday_sales || 0);
    const monthSales = parseFloat(summary.month_sales || 0);
    const todayOrders = parseInt(summary.today_orders || 0);
    const cashierCount = parseInt(summary.cashier_count || 0);
    const lowStockCount = parseInt(summary.low_stock_count || 0);
    const outOfStockCount = parseInt(summary.out_of_stock_count || 0);
    const wellStockedCount = parseInt(summary.well_stocked_count || 0);
    const totalItems = parseInt(summary.total_items || 0);

    // Calculate percentage change vs yesterday
    const pctChange = yesterdaySales > 0
        ? ((todaySales - yesterdaySales) / yesterdaySales * 100).toFixed(1)
        : '0.0';
    const pctSign = pctChange >= 0 ? '+' : '';

    // Today Sales Card
    const todaySalesEl = document.querySelector('.sales-card h2');
    const todaySalesPctEl = document.querySelector('.sales-card .positive-text');
    const yesterdayEl = document.querySelector('.sales-comparison div:nth-child(1) strong');
    const monthEl = document.querySelector('.sales-comparison div:nth-child(2) strong');

    if (todaySalesEl) todaySalesEl.textContent = `\u20B1${todaySales.toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (todaySalesPctEl) todaySalesPctEl.textContent = `${pctSign}${pctChange}% vs yesterday`;
    if (yesterdayEl) yesterdayEl.textContent = `\u20B1${yesterdaySales.toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    if (monthEl) monthEl.textContent = `\u20B1${monthSales.toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

    // Transactions Card
    const transactionsEl = document.querySelector('.summary-card:nth-child(2) h2');
    const transactionsPctEl = document.querySelector('.summary-card:nth-child(2) p');
    if (transactionsEl) transactionsEl.textContent = todayOrders;
    if (transactionsPctEl) transactionsPctEl.textContent = `+${todayOrders} today`;

    // Customers Card
    const customersEl = document.querySelector('.summary-card:nth-child(3) h2');
    if (customersEl) customersEl.textContent = cashierCount || todayOrders; // Using cashier count or orders as proxy

    // Low Stock Card (Dashboard KPI)
    const lowStockEl = document.querySelector('.summary-card:nth-child(4) h2');
    if (lowStockEl) lowStockEl.textContent = lowStockCount + outOfStockCount;

    // Calculate percentages for stock alerts
    const outPct = totalItems ? (outOfStockCount / totalItems * 100).toFixed(1) : 0;
    const lowPct = totalItems ? (lowStockCount / totalItems * 100).toFixed(1) : 0;
    const goodPct = totalItems ? (wellStockedCount / totalItems * 100).toFixed(1) : 0;

    // Dashboard Stock Alerts (right sidebar) - use dashboard page element IDs
    const dashTotalEl = document.getElementById('dashStockTotal');
    const dashOutEl = document.getElementById('dashOutLegend');
    const dashLowEl = document.getElementById('dashLowLegend');
    const dashWellEl = document.getElementById('dashWellLegend');

    if (dashTotalEl) dashTotalEl.textContent = totalItems;
    if (dashOutEl) dashOutEl.textContent = `${outOfStockCount} (${outPct}%)`;
    if (dashLowEl) dashLowEl.textContent = `${lowStockCount} (${lowPct}%)`;
    if (dashWellEl) dashWellEl.textContent = `${wellStockedCount} (${goodPct}%)`;

    // Stock Alerts Donut Chart - use API values (for Stock Alerts page)
    const totalCountEl = document.getElementById('totalCount');
    const outLegendEl = document.getElementById('outLegend');
    const lowLegendEl = document.getElementById('lowLegend');
    const goodLegendEl = document.getElementById('goodLegend');
    const outPercentEl = document.getElementById('outPercent');
    const lowPercentEl = document.getElementById('lowPercent');
    const goodPercentEl = document.getElementById('goodPercent');
    const outCardCountEl = document.getElementById('outCardCount');
    const lowCardCountEl = document.getElementById('lowCardCount');
    const goodCardCountEl = document.getElementById('goodCardCount');
    const stockDonutEl = document.getElementById('stockDonut');

    if (totalCountEl) totalCountEl.textContent = totalItems;
    if (outLegendEl) outLegendEl.textContent = outOfStockCount;
    if (lowLegendEl) lowLegendEl.textContent = lowStockCount;
    if (goodLegendEl) goodLegendEl.textContent = wellStockedCount;
    if (outPercentEl) outPercentEl.textContent = `(${outPct}%)`;
    if (lowPercentEl) lowPercentEl.textContent = `(${lowPct}%)`;
    if (goodPercentEl) goodPercentEl.textContent = `(${goodPct}%)`;
    if (outCardCountEl) outCardCountEl.textContent = outOfStockCount;
    if (lowCardCountEl) lowCardCountEl.textContent = lowStockCount;
    if (goodCardCountEl) goodCardCountEl.textContent = wellStockedCount;

    if (stockDonutEl) {
        stockDonutEl.style.background = totalItems
            ? `conic-gradient(
                #e95349 0% ${outPct}%,
                #f4df9c ${outPct}% ${parseFloat(outPct) + parseFloat(lowPct)}%,
                #609b6b ${parseFloat(outPct) + parseFloat(lowPct)}% 100%
            )`
            : "#dfe5df";
    }

    // Dashboard Stock Alerts Donut Chart (canvas id="stockChart")
    const stockChartCanvas = document.getElementById('stockChart');
    if (stockChartCanvas && window.Chart) {
        renderStockDoughnutChart(stockChartCanvas, {
            out_of_stock_count: outOfStockCount,
            low_stock_count: lowStockCount,
            well_stocked_count: wellStockedCount
        });
    }

    // Items Needing Attention
    const attentionSection = document.querySelector('.attention-section');
    if (attentionSection && lowStockItems.length > 0) {
        const attentionItems = lowStockItems.slice(0, 5);
        const itemsHtml = attentionItems.map(item => {
            const status = item.stock_quantity <= 0 ? 'Out of Stock' : 'Low Stock';
            const statusClass = item.stock_quantity <= 0 ? 'out-status' : 'low-status';
            return `
                <div class="attention-item">
                    <div>
                        <span>${item.item_name}</span>
                        <small>${item.stock_quantity} ${item.unit || 'pcs'}</small>
                    </div>
                    <span class="stock-status ${statusClass}">${status}</span>
                </div>
            `;
        }).join('');
        attentionSection.innerHTML = `
            <h4>Items Needing Attention</h4>
            ${itemsHtml}
            <button class="view-items-button" type="button" data-go-page="stock-alerts">
                View All Items
                <i class="bx bx-arrow-right"></i>
            </button>
        `;
    } else if (attentionSection) {
        attentionSection.innerHTML = `
            <h4>Items Needing Attention</h4>
            <p style="color: #7f8c8d; font-size: 13px; text-align: center; padding: 20px;">All items well stocked</p>
            <button class="view-items-button" type="button" data-go-page="stock-alerts">
                View All Items
                <i class="bx bx-arrow-right"></i>
            </button>
        `;
    }

    // Sales by Day Chart (Last 7 Days)
    const salesChartCanvas = document.getElementById('salesChart');
    if (salesChartCanvas && window.Chart) {
        renderSalesByDayChart(salesChartCanvas, salesByDay);
    }

    // Today's Item Usage Chart
    const usageChartCanvas = document.getElementById('usageChart');
    if (usageChartCanvas && window.Chart) {
        renderTodayItemUsageChart(usageChartCanvas, todayItemUsage);
    }

    // Payment Method Breakdown
    if (paymentBreakdown.length > 0) {
        const cashEl = document.getElementById('cashPercentage');
        const ewalletEl = document.getElementById('ewalletPercentage');
        const cardEl = document.getElementById('cardPercentage');
        const paymentPieEl = document.getElementById('paymentPie');

        const totalPayments = paymentBreakdown.reduce((sum, p) => sum + parseFloat(p.total || 0), 0);
        const cash = paymentBreakdown.find(p => p.payment_method?.toLowerCase().includes('cash'));
        const ewallet = paymentBreakdown.find(p => p.payment_method?.toLowerCase().includes('gcash') || p.payment_method?.toLowerCase().includes('ewallet') || p.payment_method?.toLowerCase().includes('maya'));
        const card = paymentBreakdown.find(p => p.payment_method?.toLowerCase().includes('card') || p.payment_method?.toLowerCase().includes('credit') || p.payment_method?.toLowerCase().includes('debit'));

        if (cashEl && totalPayments > 0) {
            const cashPct = ((parseFloat(cash?.total || 0) / totalPayments) * 100).toFixed(0);
            cashEl.textContent = `Cash ${cashPct}%`;
        }
        if (ewalletEl && totalPayments > 0) {
            const ewalletPct = ((parseFloat(ewallet?.total || 0) / totalPayments) * 100).toFixed(0);
            ewalletEl.textContent = `E-wallet ${ewalletPct}%`;
        }
        if (cardEl && totalPayments > 0) {
            const cardPct = ((parseFloat(card?.total || 0) / totalPayments) * 100).toFixed(0);
            cardEl.textContent = `Card ${cardPct}%`;
        }
    }

    // Recent Transactions Table
    const transactionsTbody = document.querySelector('.transactions-table tbody');
    if (transactionsTbody && recentOrders.length > 0) {
        transactionsTbody.innerHTML = recentOrders.slice(0, 5).map(order => {
            const time = order.created_at ? new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '';
            const receiptNo = order.order_number || `ORD-${order.order_id}`;
            const customer = order.order_type || 'Customer';
            const total = parseFloat(order.total_amount || 0);
            const itemsHtml = 'Order items'; // Would need order_items join
            return `
                <tr>
                    <td>${time}</td>
                    <td>${receiptNo}</td>
                    <td>${customer}</td>
                    <td>${itemsHtml}</td>
                    <td>\u20B1${total.toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td>Cash</td> <!-- Would need payment_method from payments table -->
                    <td>${order.username || 'Unknown'}</td>
                </tr>
            `;
        }).join('');
    } else if (transactionsTbody) {
        transactionsTbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: #7f8c8d; padding: 24px;">No recent transactions</td>
            </tr>
        `;
    }
}

// Render Stock Alerts Doughnut Chart
function renderStockDoughnutChart(canvas, summary) {
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    const outCount = parseInt(summary.out_of_stock_count || 0, 10);
    const lowCount = parseInt(summary.low_stock_count || 0, 10);
    const goodCount = parseInt(summary.well_stocked_count || 0, 10);
    const hasItems = (outCount + lowCount + goodCount) > 0;

    canvas.chartInstance = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: ['Out of Stock', 'Low Stock', 'Well Stocked'],
            datasets: [{
                data: hasItems ? [outCount, lowCount, goodCount] : [0, 0, 1],
                backgroundColor: hasItems ? ['#e95349', '#f4df9c', '#609b6b'] : ['#dfe5df', '#dfe5df', '#dfe5df'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '68%',
            plugins: {
                legend: { display: false },
                tooltip: { enabled: hasItems }
            }
        }
    });
}

// Render Sales by Day Chart (Last 7 Days) - BAR_ONLY as per requirement
function renderSalesByDayChart(canvas, salesByDay) {
    // Destroy existing chart if any (prevents canvas-in-use error)
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    const labels = salesByDay.map(d => d.day_name);
    const revenueData = salesByDay.map(d => parseFloat(d.revenue) || 0);

    canvas.chartInstance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue (\u20B1)',
                data: revenueData,
                backgroundColor: 'rgba(96, 155, 107, 0.8)',
                borderColor: '#609b6b',
                borderWidth: 1,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Revenue: \u20B1${context.raw.toLocaleString('en-PH', {minimumFractionDigits: 2})}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    beginAtZero: true,
                    title: { display: true, text: 'Revenue (\u20B1)', font: { size: 10 } },
                    ticks: { font: { size: 10 }, callback: val => '\u20B1' + val.toLocaleString() },
                    grid: { color: 'rgba(0,0,0,0.05)' }
                },
                x: {
                    ticks: { font: { size: 10 } },
                    grid: { display: false }
                }
            }
        }
    });
}

// Render Today's Item Usage Chart - Line chart with Cafe Agapita theme
function renderTodayItemUsageChart(canvas, todayItemUsage) {
    // Destroy existing chart if any
    if (canvas.chartInstance) {
        canvas.chartInstance.destroy();
    }

    if (todayItemUsage.length === 0) {
        // Render empty state
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = '14px Arial';
        ctx.fillStyle = '#7f8c8d';
        ctx.textAlign = 'center';
        ctx.fillText('No items sold today', canvas.width / 2, canvas.height / 2);
        return;
    }

    const labels = todayItemUsage.map(d => d.item_name);
    const qtyData = todayItemUsage.map(d => d.qty);

    // Cafe Agapita theme colors
    const primaryGreen = '#609b6b';
    const primaryGreenLight = 'rgba(96, 155, 107, 0.15)';
    const primaryGreenMedium = 'rgba(96, 155, 107, 0.3)';

    canvas.chartInstance = new Chart(canvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Quantity Used',
                data: qtyData,
                fill: true,
                backgroundColor: primaryGreenLight,
                borderColor: primaryGreen,
                borderWidth: 2.5,
                pointBackgroundColor: primaryGreen,
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
                pointHoverBackgroundColor: primaryGreen,
                pointHoverBorderColor: '#fff',
                pointHoverBorderWidth: 2,
                tension: 0.3,
                spanGaps: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(45, 28, 19, 0.92)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 12,
                    titleFont: { size: 12, weight: '600' },
                    bodyFont: { size: 11 },
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return `Qty: ${context.raw}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { font: { size: 10 }, color: '#6d7870', maxRotation: 45, minRotation: 45 }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.04)' },
                    ticks: { font: { size: 10 }, color: '#6d7870', stepSize: 1, precision: 0 },
                    title: { display: true, text: 'Quantity', font: { size: 10, weight: '500' }, color: '#6d7870' }
                }
            },
            layout: {
                padding: { top: 8, right: 12, bottom: 8, left: 4 }
            }
        }
    });
}

/* =========================================
   CAFE AGAPITA - STOCK ALERTS
========================================= */

(() => {
    const page = document.getElementById("stockAlertsPage");
    if (!page || page.dataset.initialized === "true") return;
    page.dataset.initialized = "true";

    const $ = id => document.getElementById(id);

    // Use API data for inventory
    function getInventory() {
        return window.adminAPI?.getState().kitchenItems?.concat(
            window.adminAPI?.getState().beverageItems || [],
            window.adminAPI?.getState().cakeItems || []
        ) || [];
    }

    let filter = "All";
    let selectedItem = null;
    const requested = new Set();

    // STOCK STATUS
    function getStatus(item) {
        const current = Number(item.ending || item.stock_quantity || 0);
        const min = Number(item.minimum || item.min_stock || item.reorder_level || 0);
        if (current <= 0) return "Out of Stock";
        if (current <= min) return "Low Stock";
        return "Well Stocked";
    }

    // SAFE TEXT
    function safeText(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // NOTIFICATION - themed toast pinned to the Stock Alerts page (REF: stockToast)
    function toast(message) {
        const element = $("stockToast");
        if (element) {
            element.textContent = message;
            element.classList.add("show");

            clearTimeout(window.stockToastTimer);

            window.stockToastTimer = setTimeout(() => {
                element.classList.remove("show");
            }, 2500);
        } else {
            showToast(message);
        }
    }

    // UPDATE DASHBOARD
    function updateSummary() {
        const inventory = getInventory();
        const counts = {
            "Out of Stock": 0,
            "Low Stock": 0,
            "Well Stocked": 0
        };

        inventory.forEach(item => {
            counts[getStatus(item)]++;
        });

        const total = inventory.length;

        $("totalCount").textContent = total;

        $("outLegend").textContent = counts["Out of Stock"];
        $("lowLegend").textContent = counts["Low Stock"];
        $("goodLegend").textContent = counts["Well Stocked"];

        $("outCardCount").textContent = counts["Out of Stock"];
        $("lowCardCount").textContent = counts["Low Stock"];
        $("goodCardCount").textContent = counts["Well Stocked"];

        const out = total ? counts["Out of Stock"] / total * 100 : 0;
        const low = total ? counts["Low Stock"] / total * 100 : 0;
        const good = total ? counts["Well Stocked"] / total * 100 : 0;

        $("outPercent").textContent = `(${out.toFixed(1)}%)`;
        $("lowPercent").textContent = `(${low.toFixed(1)}%)`;
        $("goodPercent").textContent = `(${good.toFixed(1)}%)`;

        $("stockDonut").style.background = total
            ? `conic-gradient(
                #e95349 0% ${out}%,
                #f4df9c ${out}% ${out + low}%,
                #609b6b ${out + low}% 100%
            )`
            : "#dfe5df";
    }

    // DISPLAY TABLE
    function renderTable() {
        const inventory = getInventory();
        const search = $("stockSearch").value.toLowerCase().trim();

        const results = inventory.filter(item => {
            const matchesName = String(item.name || "").toLowerCase().includes(search);
            const matchesFilter =
                filter === "All" || getStatus(item) === filter;

            return matchesName && matchesFilter;
        });

        let rows = results.map(item => {
            const status = getStatus(item);
            const cls = status === "Out of Stock" ? "out"
                : status === "Low Stock" ? "low" : "good";

            const icon = cls === "good" ? "&#10003;" : "&#9888;";

            const current = Number(item.ending || item.stock_quantity || 0);
            const beginning = Number(item.beginning || item.opening_stock || 0);
            const min = Number(item.minimum || item.min_stock || item.reorder_level || 0);
            const uom = item.umo || item.unit || '-';

            // Request Delivery button shows for ALL statuses (Out of Stock, Low Stock, Well Stocked)
            const isRequested = requested.has(item.id);
            const requestBtnText = isRequested ? "Requested" : "Request Delivery";
            const requestBtnDisabled = isRequested ? "disabled" : "";
            const requestBtnClass = isRequested ? "stock-delivery-btn requested" : "stock-delivery-btn";

            return `
                <tr data-id="${item.id}" data-status="${status}">
                    <td>${safeText(item.name)}</td>
                    <td>${safeText(uom)}</td>
                    <td>${beginning}</td>
                    <td>${current}</td>
                    <td>${min}</td>

                    <td>
                        <span class="stock-status ${cls}">
                            ${icon} ${status}
                        </span>
                    </td>

                    <td>
                      <div class="stock-actions">

            <button type="button"
                class="${requestBtnClass}"
                data-delivery="${item.id}"
                ${requestBtnDisabled}>
                ${requestBtnText}
            </button>

</div>
                    </td>
                </tr>
            `;
        });

        // EMPTY TABLE ROWS TO MATCH FIGMA
        const emptyRows = Math.max(0, 8 - results.length);

        for (let i = 0; i < emptyRows; i++) {
            rows.push(`
                <tr class="stock-blank-row">
                    <td></td><td></td><td></td>
                    <td></td><td></td><td></td><td></td>
                </tr>
            `);
        }

        $("stockTableBody").innerHTML = rows.join("");

        $("stockEmpty").classList.toggle(
            "hidden",
            results.length > 0
        );

        updateSummary();

        // Notify the bell (and any other listener) that alert data changed
        window.dispatchEvent(new CustomEvent("stockalerts:changed"));
    }

    // FILTER
    function setFilter(value) {
        filter = value;

        $("stockStatusFilter").value = value;

        // Update ALL filter button
        $("stockAllFilter").classList.toggle(
            "active",
            value === "All"
        );

        // Update pill filter buttons
        document.querySelectorAll(".stock-filter-pill").forEach(pill => {
            pill.classList.toggle("active", pill.dataset.filter === value);
        });

        renderTable();
    }

    $("stockSearch").addEventListener("input", renderTable);

    $("stockAllFilter").addEventListener("click", () => {
        setFilter("All");
    });

    // Pill filter buttons
    document.querySelectorAll(".stock-filter-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            setFilter(pill.dataset.filter);
        });
    });

    $("stockStatusFilter").addEventListener("change", event => {
        setFilter(event.target.value);
    });

    // SUMMARY CARD FILTERS
    page.querySelectorAll(".stock-summary-card").forEach(card => {
        card.addEventListener("click", () => {
            setFilter(card.dataset.filter);
        });
    });

    // OPEN REQUEST FORM - label switches: Transfer In (Well/Low Stock) vs Beginning Inventory (Out of Stock)
    function openRequest(item = null) {
        selectedItem = item ? item.id : null;

        $("requestItemName").value = item ? item.name : "";
        const uomRaw = item ? (item.umo || item.unit || 'Serving') : 'Serving';
        $("requestUom").value = uomRaw.charAt(0).toUpperCase() + uomRaw.slice(1);

        $("requestTransfer").value = 0;
        $("requestMinStock").value = item ? item.min : 0;

        // Set category based on item
        const itemCategory = item ? (item.itemCategory || item.category || "Kitchen") : "Kitchen";
        $("requestCategory").value = itemCategory;

        // Conditional label: Beginning Inventory for Out of Stock, Transfer In otherwise
        const status = item ? getStatus(item) : "Well Stocked";
        const labelEl = $("requestTransferLabel");
        if (labelEl) {
            labelEl.textContent = status === "Out of Stock" ? "Beginning Inventory" : "Transfer In";
        }

        $("requestItemName").focus();
        $("stockRequestPanel").classList.remove("hidden");
    }

    // DELIVERY REQUEST BUTTON
    // Stock Edit Modal functions
    const stockEditModal = document.getElementById("stockEditModal");
    const stockEditForm = document.getElementById("stockEditForm");
    const editNameInput = document.getElementById("editName");
    const editCancelBtn = document.getElementById("editCancel");
    let stockEditItemId = null;
    let stockEditItem = null;

    // Map main category names to inventory_category_id (matches DB: Kitchen=3, Beverage=2, Cake & Pastry=1)
    const stockCategoryIds = {
        "Kitchen": 3,
        "Beverage": 2,
        "Cake & Pastry": 1
    };

    function openStockEditModal(item) {
        if (!item || !item.id || !item.name) return; // never open with an empty name field
        stockEditItemId = item.id;
        stockEditItem = item;
        editNameInput.value = item.name;
        if (stockEditModal) {
            stockEditModal.classList.remove("hidden");
        }
        editNameInput.focus();
    }

    function closeStockEditModal() {
        if (stockEditModal) {
            stockEditModal.classList.add("hidden");
        }
        if (stockEditForm) {
            stockEditForm.reset();
        }
        stockEditItemId = null;
        stockEditItem = null;
    }

    // Export for cross-module calls (e.g., admin-api.js Stock Alerts edit)
    window.openStockEditModal = openStockEditModal;
    window.closeStockEditModal = closeStockEditModal;

    if (editCancelBtn) {
        // Ensure cancel button never submits the form
        editCancelBtn.type = "button";
        editCancelBtn.addEventListener("click", closeStockEditModal);
    }

    if (stockEditForm) {
        stockEditForm.addEventListener("submit", async event => {
            event.preventDefault();
            const newName = editNameInput.value.trim();
            if (!newName) {
                toast("Item name is required.");
                return;
            }

            const item = stockEditItem;
            if (!item || !stockEditItemId) {
                toast("Item not found.");
                closeStockEditModal();
                return;
            }

            try {
                // Only the name changes - pass current values back untouched so
                // the PUT endpoint never overwrites live stock/min levels.
                const result = await window.api.updateInventoryItem(stockEditItemId, {
                    item_name: newName,
                    inventory_category_id: stockCategoryIds[item.itemCategory] || 1,
                    sub_category: item.subCategory || '',
                    unit: item.uom || 'pcs',
                    stock_quantity: Number(item.ending ?? item.stock_quantity ?? 0),
                    min_stock: Number(item.minimum ?? item.min_stock ?? 0),
                    is_active: 1
                });

                if (result.ok) {
                    // Update the local row so the table reflects the change instantly
                    item.name = newName;
                    renderTable();
                    toast("Item updated successfully.");

                    // Re-sync stock alert counts so the Stock Alerts page and
                    // Dashboard stay in agreement after the change.
                    if (window.adminAPI?.loadStockAlerts) {
                        await window.adminAPI.loadStockAlerts();
                    }
                    if (window.adminAPI?.loadDashboardData) {
                        await window.adminAPI.loadDashboardData();
                    }
                    renderDashboard();
                } else {
                    toast(result.error || "Failed to update item.");
                }
            } catch (error) {
                console.error("Failed to update item:", error);
                toast(error.message || "Failed to update item. Please try again.");
            }

            closeStockEditModal();
        });
    }

    if (stockEditModal) {
        stockEditModal.addEventListener("click", event => {
            if (event.target === stockEditModal) {
                closeStockEditModal();
            }
        });
    }

    // Close on Escape key
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && stockEditModal && !stockEditModal.classList.contains("hidden")) {
            closeStockEditModal();
        }
    });

    $("stockTableBody").addEventListener("click", event => {
        const delivery = event.target.closest("[data-delivery]");

        if (delivery) {
            const item = getInventory().find(
                entry => entry.id === Number(delivery.dataset.delivery)
            );

            openRequest(item);
            return;
        }
    });

    // REFRESH ON TAB OPEN - listen for page shown event
    document.addEventListener("admin:page-shown", function (event) {
        if (event.detail && event.detail.page === "stock-alerts") {
            if (window.adminAPI && window.adminAPI.loadStockAlerts) {
                window.adminAPI.loadStockAlerts().then(() => {
                    // Ensure inventory data is loaded before rendering
                    if (window.adminAPI && window.adminAPI.loadKitchenInventory && window.adminAPI.loadBeverageInventory && window.adminAPI.loadCakeInventory) {
                        Promise.all([
                            window.adminAPI.loadKitchenInventory(),
                            window.adminAPI.loadBeverageInventory(),
                            window.adminAPI.loadCakeInventory()
                        ]).then(() => {
                            renderTable();
                        });
                    } else {
                        renderTable();
                    }
                });
            }
        }
    });

    // SUBMIT REQUEST - creates a delivery record via API
    // Transfer In for Well/Low Stock; Beginning Inventory for Out of Stock
    $("stockRequestForm").addEventListener("submit", async event => {
        event.preventDefault();

        const name = $("requestItemName").value.trim();
        const uom = $("requestUom").value;
        const amount = Number($("requestTransfer").value);
        const min = Number($("requestMinStock").value);
        const category = $("requestCategory").value;

        if (!name || !Number.isInteger(amount) || amount <= 0 ||
            !Number.isInteger(min) || min < 0) {
            toast("Please enter valid request details.");
            return;
        }

        const item = getInventory().find(entry =>
            entry.id === selectedItem
        );

        if (!item) {
            toast("Item not found. Please select an item from the list.");
            return;
        }

        requested.add(item.id);

        // Conditional restock mode: Out of Stock -> Beginning Inventory, else Transfer In
        const status = getStatus(item);
        const isOutOfStock = status === "Out of Stock";

        try {
            const result = await window.api.createDeliveryRecord({
                inventory_id: item.id,
                beginning_inv: isOutOfStock ? amount : (Number(item.beginning || item.opening_stock || 0)),
                transfer_in: isOutOfStock ? 0 : amount,
                rejects: 0,
                status: "Not Delivered",
                delivery_date: new Date().toISOString().split('T')[0],
                is_beginning_inventory: isOutOfStock ? 1 : 0
            });

            if (result.ok) {
                // Stock actually updates when the delivery is marked Confirmed/Partial
                renderTable();

                // Refresh Delivery Orders, Stock Alerts, Daily Inventory, Dashboard
                if (window.adminAPI?.loadDeliveryRecords) {
                    await window.adminAPI.loadDeliveryRecords();
                }
                if (window.loadDeliveryRecords) {
                    await window.loadDeliveryRecords();
                }
                if (window.renderDeliveryTable) {
                    window.renderDeliveryTable();
                }
                if (window.adminAPI?.loadStockAlerts) {
                    await window.adminAPI.loadStockAlerts();
                }
                if (window.adminAPI?.loadDashboardData) {
                    await window.adminAPI.loadDashboardData();
                }
                if (typeof renderDashboard === 'function') {
                    renderDashboard();
                }

                // Refresh Daily Inventory if visible
                window.dispatchEvent(new CustomEvent('admin:daily-inventory-refresh'));

                toast(isOutOfStock
                    ? "Beginning Inventory delivery requested."
                    : "Transfer In delivery requested.");
            } else {
                requested.delete(item.id);
                toast(result.error || "Failed to create delivery request.");
            }
        } catch (error) {
            requested.delete(item.id);
            console.error("Failed to create delivery request:", error);
            toast(error.message || "Failed to create delivery request. Please try again.");
        }

        $("requestTransfer").value = 0;
        $("requestItemName").value = "";
        selectedItem = null;

        setFilter("All");
        $("stockRequestPanel").classList.add("hidden");
    });

    // CANCEL REQUEST
    $("stockCancelRequest").addEventListener("click", () => {
        $("stockRequestPanel").classList.add("hidden");
        $("stockRequestForm").reset();
        $("requestTransfer").value = 0;
        selectedItem = null;
        toast("Request cancelled.");
    });

    // INITIAL DISPLAY
    renderTable();

})();

/* =========================================
   CAFE AGAPITA - TRANSACTION HISTORY
   SEARCH / FILTER / CHART / EXPORT / PRINT
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const tableBody = document.getElementById("transactionTableBody");
    const emptyState = document.getElementById("transactionEmpty");
    const searchInput = document.getElementById("transactionSearch");
    const dateInput = document.getElementById("transactionDate");

    if (!tableBody || !dateInput) return;

    // =====================================
    // SAMPLE TRANSACTION DATA
    // Replace these with your real records
    // =====================================

    let transactions = [];

    function normalizePaymentMethod(raw) {
        const val = String(raw || "Cash").trim().toLowerCase();
        if (val.includes("wallet") || val.includes("gcash") || val.includes("maya") || val.includes("paymaya")) {
            return "E-wallet";
        }
        if (val.includes("card") || val.includes("credit") || val.includes("debit")) {
            return "Card";
        }
        return "Cash";
    }

    async function loadTransactionsFromAPI() {
        const baseDateStr = (dateInput && dateInput.value) ? dateInput.value : getLocalDate(new Date());
        const baseDate = parseDate(baseDateStr);
        const fromDate = new Date(baseDate.getFullYear(), baseDate.getMonth() - 5, 1);
        const toDate = new Date(baseDate);
        toDate.setDate(toDate.getDate() + 1);

        const loader = window.adminAPI && window.adminAPI.loadTransactionHistory
            ? window.adminAPI.loadTransactionHistory
            : null;

        if (!loader) return;

        try {
            const data = await loader({
                date_from: getLocalDate(fromDate),
                date_to: getLocalDate(toDate),
                per_page: 100
            });

            const rows = Array.isArray(data?.transactions) ? data.transactions : [];

            transactions = rows.map(txn => {
                const rawDate = txn.created_at || "";
                const datePart = rawDate ? String(rawDate).split(/[ T]/)[0] : getLocalDate(new Date());
                const paymentRaw = txn.receipt_payment_method || txn.payment_method || "cash";

                return {
                    date: datePart,
                    receipt: txn.receipt_number || txn.order_number || `ORD-${txn.order_id}`,
                    customer: txn.order_type === "Dine-in"
                        ? (txn.table_code ? `Table ${txn.table_code}` : "Dine-in Customer")
                        : "Takeout Customer",
                    items: txn.items_count || 0,
                    itemsText: txn.items_text || "",
                    total: Number(txn.total_amount) || 0,
                    payment: normalizePaymentMethod(paymentRaw),
                    cashier: txn.cashier_display || txn.cashier_username || "Staff",
                    // Detail-modal fields (persisted totals, receipt fallbacks)
                    orderId: txn.order_id,
                    status: txn.order_status,
                    subtotal: Number(txn.gross_sales) || 0,
                    discount: Number(txn.discount_calc) || 0,
                    netSales: Number(txn.net_sales) || 0,
                    vat: Number(txn.vat_amount_calc) || 0,
                    serviceCharge: Number(txn.service_charge_calc) || 0,
                    totalDue: Number(txn.total_due) || Number(txn.total_amount) || 0,
                    tendered: Number(txn.amount_tendered_calc) || 0,
                    change: Number(txn.change_calc) || 0,
                    method: String(paymentRaw),
                    itemsList: Array.isArray(txn.items) ? txn.items : []
                };
            });

            updatePage();
        } catch (err) {
            console.error("Failed to load live transactions:", err);
        }
    }

    loadTransactionsFromAPI();
    dateInput.addEventListener("change", loadTransactionsFromAPI);
    document.querySelectorAll('[data-page="transactionsPage"], [data-target="transactionsPage"], a[href="#transactionsPage"], .nav-item').forEach(el => {
        if ((el.dataset && (el.dataset.page === "transactionsPage" || el.dataset.target === "transactionsPage")) ||
            /transaction/i.test(el.textContent || "")) {
            el.addEventListener("click", loadTransactionsFromAPI);
        }
    });

    // FRESH LOAD on every navigation to Reports -> Transaction History
    document.addEventListener("admin:page-shown", function (event) {
        if (event.detail && event.detail.page === "transaction-history") {
            loadTransactionsFromAPI();
        }
    });

   

    let activePeriod = "daily";
    let activeFilter = "all";

    // =====================================
    // HELPERS
    // =====================================

    function money(value) {
        return Number(value || 0).toLocaleString("en-PH", {
            style: "currency",
            currency: "PHP"
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char];
        });
    }

    function getLocalDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseDate(value) {
        const parts = value.split("-").map(Number);
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    function formatDate(value) {
        if (!value) return "";

        return parseDate(value).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function getSelectedDate() {
        return dateInput.value || getLocalDate(new Date());
    }

    // =====================================
    // PERIOD FILTER
    // =====================================

    function getPeriodTransactions() {

        const selected = parseDate(getSelectedDate());

        return transactions.filter(transaction => {

            const transactionDate = parseDate(transaction.date);

            if (activePeriod === "daily") {
                return transaction.date === getSelectedDate();
            }

            if (activePeriod === "weekly") {

                const start = new Date(selected);
                const day = start.getDay();

                start.setDate(start.getDate() - day);

                const end = new Date(start);
                end.setDate(start.getDate() + 6);

                return transactionDate >= start &&
                       transactionDate <= end;
            }

            if (activePeriod === "monthly") {

                return transactionDate.getFullYear() === selected.getFullYear() &&
                       transactionDate.getMonth() === selected.getMonth();
            }

            return true;
        });
    }

    // =====================================
    // SEARCH AND TRANSACTION FILTER
    // =====================================

    function getFilteredTransactions() {

        let results = getPeriodTransactions();

        const search = searchInput.value.toLowerCase().trim();

        if (activeFilter === "sales") {
            results = results.filter(t => Number(t.total) > 0);
        }

        if (activeFilter === "cash") {
            results = results.filter(t =>
                t.payment.toLowerCase() === "cash"
            );
        }

        if (search) {
            results = results.filter(t =>
                [
                    t.date,
                    t.receipt,
                    t.customer,
                    t.items,
                    t.total,
                    t.payment,
                    t.cashier
                ].some(value =>
                    String(value).toLowerCase().includes(search)
                )
            );
        }

        return results;
    }

    // =====================================
    // TABLE DISPLAY
    // =====================================

    function renderTable() {

        const results = getFilteredTransactions();

        tableBody.innerHTML = "";

        results.forEach(transaction => {

            const paymentClass = "payment-" + transaction.payment.toLowerCase()
                .replace(/[^a-z]/g, "");

            const row = document.createElement("tr");

            row.className = "transaction-data-row";
            row.dataset.orderId = transaction.orderId || "";

            row.innerHTML = `
                <td>${escapeHTML(formatDate(transaction.date))}</td>
                <td>${escapeHTML(transaction.receipt)}</td>
                <td>${escapeHTML(transaction.customer)}</td>
                <td>${escapeHTML(transaction.items)}</td>
                <td>${money(transaction.total)}</td>
                <td>
                    <span class="payment-badge ${paymentClass}">
                        ${escapeHTML(transaction.payment)}
                    </span>
                </td>
                <td>${escapeHTML(transaction.cashier)}</td>
            `;

            row.addEventListener("click", function () {
                openTransactionDetails(transaction);
            });

            tableBody.appendChild(row);
        });

          emptyState.style.display = results.length > 0 ? "none" : "block";
        renderSummary();
    }

    // =====================================
    // TRANSACTION DETAILS MODAL
    // =====================================

    function openTransactionDetails(txn) {

        const modal = document.getElementById("transactionDetailsModal");
        const body = document.getElementById("transactionDetailsBody");

        if (!modal || !body) return;

        const statusLabel = txn.status === "cancelled" ? "Voided" : "Completed";
        const statusClass = txn.status === "cancelled" ? "txn-status-voided" : "txn-status-paid";

        const itemsRows = (txn.itemsList && txn.itemsList.length)
            ? txn.itemsList.map(it => `
                <tr>
                    <td>${escapeHTML(it.item_name_snapshot || it.item_name || "Item")}</td>
                    <td class="num">${Number(it.quantity || 0)}</td>
                    <td class="num">${money(it.price_snapshot ?? it.price ?? 0)}</td>
                    <td class="num">${money(it.subtotal ?? 0)}</td>
                </tr>
            `).join("")
            : `<tr><td colspan="4" class="txn-modal-empty">${escapeHTML(txn.itemsText || "No item records")}</td></tr>`;

        body.innerHTML = `
            <div class="txn-detail-header">
                <div>
                    <span class="txn-detail-label">Receipt No.</span>
                    <strong class="txn-detail-receipt">${escapeHTML(txn.receipt)}</strong>
                </div>
                <span class="txn-status-badge ${statusClass}">${statusLabel}</span>
            </div>

            <div class="txn-detail-meta">
                <div><span>Date</span><strong>${escapeHTML(formatDate(txn.date))}</strong></div>
                <div><span>Customer</span><strong>${escapeHTML(txn.customer)}</strong></div>
                <div><span>Payment Method</span><strong>${escapeHTML(capitalize(txn.method || txn.payment))}</strong></div>
                <div><span>Cashier</span><strong>${escapeHTML(txn.cashier)}</strong></div>
            </div>

            <table class="txn-items-table">
                <thead>
                    <tr><th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr>
                </thead>
                <tbody>${itemsRows}</tbody>
            </table>

            <div class="txn-totals">
                <div class="txn-total-row"><span>Subtotal</span><strong>${money(txn.subtotal)}</strong></div>
                <div class="txn-total-row"><span>Discount</span><strong>-${money(txn.discount)}</strong></div>
                <div class="txn-total-row"><span>Net Sales (VAT-Exempt Sale)</span><strong>${money(txn.netSales)}</strong></div>
                <div class="txn-total-row"><span>12% VAT</span><strong>${money(txn.vat)}</strong></div>
                <div class="txn-total-row"><span>6% Service Charge</span><strong>${money(txn.serviceCharge)}</strong></div>
                <div class="txn-total-row txn-total-grand"><span>Total Due</span><strong>${money(txn.totalDue)}</strong></div>
                <div class="txn-total-row"><span>Amount Tendered</span><strong>${money(txn.tendered)}</strong></div>
                <div class="txn-total-row"><span>Change</span><strong>${money(txn.change)}</strong></div>
            </div>
        `;

        modal.classList.remove("hidden");
    }

    function closeTransactionDetails() {
        const modal = document.getElementById("transactionDetailsModal");
        if (modal) modal.classList.add("hidden");
    }

    function capitalize(value) {
        const str = String(value || "");
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    document.addEventListener("click", function (event) {
        const modal = document.getElementById("transactionDetailsModal");
        if (!modal || modal.classList.contains("hidden")) return;

        if (event.target.closest("#transactionDetailsClose")) {
            closeTransactionDetails();
        } else if (event.target === modal) {
            closeTransactionDetails();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeTransactionDetails();
    });

    // =====================================
    // SALES SUMMARY
    // =====================================

     function renderSummary() {
        const today = getLocalDate(new Date());

        const total = transactions
            .filter(t => t.date === today)
            .reduce((sum, t) => sum + Number(t.total || 0), 0);

        document.getElementById("todaySales").textContent = money(total);
    }

    // =====================================
    // SALES BAR CHART
    // =====================================

    function renderChart() {

        const selected = parseDate(getSelectedDate());

        const bars = document.getElementById("salesBars");
        const subtitle = document.getElementById("chartSubtitle");

        let labels = [];
        let dates = [];

        if (activePeriod === "daily") {

            for (let i = 6; i >= 0; i--) {

                const date = new Date(selected);
                date.setDate(date.getDate() - i);

                dates.push(getLocalDate(date));

                labels.push(
                    date.toLocaleDateString("en-PH", {
                        weekday: "short"
                    })
                );
            }

            subtitle.textContent = "Last 7 days";

        } else if (activePeriod === "weekly") {

            for (let i = 3; i >= 0; i--) {

                const date = new Date(selected);
                date.setDate(date.getDate() - (i * 7));

                dates.push(getLocalDate(date));

                labels.push(
                    `Week ${4 - i}`
                );
            }

            subtitle.textContent = "Weekly sales overview";

        } else {

            for (let i = 5; i >= 0; i--) {

                const date = new Date(
                    selected.getFullYear(),
                    selected.getMonth() - i,
                    1
                );

                dates.push(getLocalDate(date));

                labels.push(
                    date.toLocaleDateString("en-PH", {
                        month: "short"
                    })
                );
            }

            subtitle.textContent = "Monthly sales overview";
        }

        const values = dates.map(date => {

            const dateObj = parseDate(date);

            return transactions
                .filter(t => {

                    const transactionDate = parseDate(t.date);

                    if (activePeriod === "daily") {
                        return t.date === date;
                    }

                    if (activePeriod === "weekly") {

                        const end = new Date(dateObj);
                        end.setDate(end.getDate() + 6);

                        return transactionDate >= dateObj &&
                               transactionDate <= end;
                    }

                    return transactionDate.getFullYear() === dateObj.getFullYear() &&
                           transactionDate.getMonth() === dateObj.getMonth();
                })
                .reduce((sum, t) => sum + Number(t.total || 0), 0);
        });

        const maxValue = Math.max(5000, ...values);

        bars.innerHTML = "";

        values.forEach((value, index) => {

            const height = Math.max(0, (value / maxValue) * 100);

            const item = document.createElement("div");
            item.className = "bar-group";

            item.innerHTML = `
                <div class="bar ${index === values.length - 1 ? "Today" : ""}"
                     style="height:${height}%"
                     title="${money(value)}">
                </div>

                <span class="bar-label">${escapeHTML(labels[index])}</span>
            `;

            bars.appendChild(item);
        });
    }

    // =====================================
    // PAYMENT BREAKDOWN
    // =====================================

    function renderPaymentBreakdown() {

        const results = getPeriodTransactions();

        const totals = {
            Cash: 0,
            "E-wallet": 0,
            Card: 0
        };

        results.forEach(t => {

            if (Object.prototype.hasOwnProperty.call(totals, t.payment)) {
                totals[t.payment] += Number(t.total || 0);
            }
        });

        const total = Object.values(totals).reduce(
            (sum, value) => sum + value, 0
        );

        const cash = total ? totals.Cash / total * 100 : 0;
        const wallet = total ? totals["E-wallet"] / total * 100 : 0;
        const card = total ? totals.Card / total * 100 : 0;

        const cashEnd = cash;
        const walletEnd = cash + wallet;

        document.getElementById("paymentPie").style.background =
            total
                ? `conic-gradient(
                    #589b78 0% ${cashEnd}%,
                    #ffbd00 ${cashEnd}% ${walletEnd}%,
                    #a68100 ${walletEnd}% 100%
                  )`
                : "#dce2dc";

        document.getElementById("cashPercentage").textContent = `Cash ${cash.toFixed(0)}%`;
        document.getElementById("ewalletPercentage").textContent = `E-wallet ${wallet.toFixed(0)}%`;
        document.getElementById("cardPercentage").textContent = `Card ${card.toFixed(0)}%`;
    }

    // =====================================
    // UPDATE EVERYTHING
    // =====================================

    function updatePage() {
        renderTable();
        renderChart();
        renderPaymentBreakdown();
    }

    // =====================================
    // PERIOD BUTTONS
    // =====================================

    document.querySelectorAll("#transactionsPage .period-btn")
        .forEach(button => {

            button.addEventListener("click", function () {

                document.querySelectorAll("#transactionsPage .period-btn")
                    .forEach(btn => btn.classList.remove("active"));

                this.classList.add("active");

                activePeriod = this.dataset.period;

                updatePage();
            });
        });

    // =====================================
    // TRANSACTION FILTERS
    // =====================================

    document.querySelectorAll("#transactionsPage .transaction-filter")
        .forEach(button => {

            button.addEventListener("click", function () {

                document.querySelectorAll("#transactionsPage .transaction-filter")
                    .forEach(btn => btn.classList.remove("active"));

                this.classList.add("active");

                activeFilter = this.dataset.filter;

                renderTable();
            });
        });

    // =====================================
    // SEARCH
    // =====================================

    searchInput.addEventListener("input", renderTable);

    // =====================================
    // DATE SELECTION
    // =====================================

    dateInput.value = getLocalDate(new Date());

    dateInput.addEventListener("change", updatePage);

    // =====================================
    // CSV EXPORT
    // =====================================

    document.getElementById("exportTransactions")
        .addEventListener("click", function () {

            const results = getFilteredTransactions();

            if (!results.length) {
                alert("No transactions available to export.");
                return;
            }

            const headers = [
                "Date",
                "Receipt No.",
                "Customer",
                "Items",
                "Total",
                "Payment",
                "Cashier"
            ];

            const rows = results.map(t => [
                t.date,
                t.receipt,
                t.customer,
                t.items,
                Number(t.total).toFixed(2),
                t.payment,
                t.cashier
            ]);

            function csvEscape(value) {
                return '"' + String(value ?? "").replace(/"/g, '""') + '"';
            }

            const csv = [
                headers,
                ...rows
            ].map(row => row.map(csvEscape).join(",")).join("\r\n");

            const blob = new Blob(
                ["\uFEFF" + csv],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = `Cafe-Agapita-Transactions-${getSelectedDate()}.csv`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        });

    // =====================================
    // PRINT REPORT
    // =====================================

    document.getElementById("printTransactions")
        .addEventListener("click", function () {

            const results = getFilteredTransactions();

            if (!results.length) {
                alert("No transactions available to print.");
                return;
            }

            const period = activePeriod.charAt(0).toUpperCase() +
                           activePeriod.slice(1);

            const reportDate = formatDate(getSelectedDate());

            const totalSales = results.reduce(
                (sum, t) => sum + Number(t.total || 0), 0
            );

            const totalItems = results.reduce(
                (sum, t) => sum + Number(t.items || 0), 0
            );

            const average = totalSales / results.length;

            const paymentTotals = {
                Cash: 0,
                "E-wallet": 0,
                Card: 0
            };

            results.forEach(t => {

                if (Object.prototype.hasOwnProperty.call(paymentTotals, t.payment)) {
                    paymentTotals[t.payment] += Number(t.total || 0);
                }
            });

            const preparedDate = new Date().toLocaleString("en-PH");

            const tableRows = results.map((t, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHTML(formatDate(t.date))}</td>
                    <td>${escapeHTML(t.receipt)}</td>
                    <td>${escapeHTML(t.customer)}</td>
                    <td>${escapeHTML(t.items)}</td>
                    <td>${escapeHTML(t.payment)}</td>
                    <td>${escapeHTML(t.cashier)}</td>
                    <td class="amount">${money(t.total)}</td>
                </tr>
            `).join("");

            const reportHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>CafÃƒÂ© Agapita - Transaction History Report</title>

<style>

    * {
        box-sizing: border-box;
    }

    body {
        font-family: Arial, sans-serif;
        color: #34443b;
        padding: 30px;
        margin: 0;
        background: white;
        font-size: 12px;
    }

    .report-header {
        text-align: center;
        border-bottom: 2px solid #405449;
        padding-bottom: 15px;
        margin-bottom: 20px;
    }

    .report-header h1 {
        font-size: 25px;
        margin: 0;
        letter-spacing: 2px;
        color: #405449;
    }

    .report-header h2 {
        font-size: 17px;
        margin: 8px 0 4px;
    }

    .report-header p {
        margin: 0;
        color: #777;
    }

    .report-info {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        line-height: 2;
        margin-bottom: 20px;
    }

    .section-title {
        font-size: 14px;
        margin: 20px 0 10px;
        padding-bottom: 6px;
        border-bottom: 1px solid #aeb9b0;
        color: #405449;
    }

    .report-summary {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
    }

    .summary-box {
        border: 1px solid #ccd5ce;
        padding: 12px;
        border-radius: 5px;
    }

    .summary-box span {
        display: block;
        font-size: 10px;
        color: #777;
        margin-bottom: 7px;
    }

    .summary-box strong {
        font-size: 15px;
        color: #34443b;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 10px;
    }

    th {
        background: #e1d8d1;
        color: #34443b;
        text-align: left;
        font-size: 10px;
        padding: 10px 6px;
    }

    td {
        border-bottom: 1px solid #ddd;
        padding: 9px 6px;
        font-size: 10px;
    }

    .amount {
        text-align: right;
        white-space: nowrap;
    }

    .total-row {
        background: #edf1ed;
        font-weight: bold;
    }

    .payment-table {
        width: 55%;
    }

    .payment-table td:last-child {
        text-align: right;
    }

    .signature-section {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 35px;
        margin-top: 65px;
        text-align: center;
    }

    .signature {
        border-top: 1px solid #333;
        padding-top: 8px;
        font-size: 11px;
    }

    .footer {
        text-align: center;
        border-top: 1px solid #ddd;
        margin-top: 45px;
        padding-top: 12px;
        color: #777;
        font-size: 10px;
        line-height: 1.8;
    }

    @page {
        size: landscape;
        margin: 12mm;
    }

    @media print {
        body {
            padding: 0;
        }

        .report-summary,
        .signature-section,
        .report-info {
            break-inside: avoid;
        }

        tr {
            break-inside: avoid;
        }
    }

</style>
</head>

<body>

    <div class="report-header">
        <h1>CAFÃƒâ€° AGAPITA</h1>
        <h2>TRANSACTION HISTORY REPORT</h2>
        <p>Official Sales and Payment Summary</p>
    </div>

    <div class="report-info">

        <div>
            <strong>Report Period:</strong> ${escapeHTML(period)}<br>
            <strong>Selected Date:</strong> ${escapeHTML(reportDate)}<br>
            <strong>Transaction Filter:</strong> ${escapeHTML(activeFilter)}
        </div>

        <div>
            <strong>Generated:</strong> ${escapeHTML(preparedDate)}<br>
            <strong>Prepared By:</strong> Makoy
        </div>

    </div>

    <h3 class="section-title">Sales Summary</h3>

    <div class="report-summary">

        <div class="summary-box">
            <span>Total Sales</span>
            <strong>${money(totalSales)}</strong>
        </div>

        <div class="summary-box">
            <span>Total Transactions</span>
            <strong>${results.length}</strong>
        </div>

        <div class="summary-box">
            <span>Total Items Sold</span>
            <strong>${totalItems}</strong>
        </div>

        <div class="summary-box">
            <span>Average Transaction</span>
            <strong>${money(average)}</strong>
        </div>

    </div>

    <h3 class="section-title">Transaction Details</h3>

    <table>

        <thead>
            <tr>
                <th>NO.</th>
                <th>DATE</th>
                <th>RECEIPT NO.</th>
                <th>CUSTOMER</th>
                <th>ITEMS</th>
                <th>PAYMENT</th>
                <th>CASHIER</th>
                <th style="text-align:right;">TOTAL</th>
            </tr>
        </thead>

        <tbody>
            ${tableRows}

            <tr class="total-row">
                <td colspan="7">TOTAL SALES</td>
                <td class="amount">${money(totalSales)}</td>
            </tr>
        </tbody>

    </table>

    <h3 class="section-title">Payment Method Breakdown</h3>

    <table class="payment-table">

        <tbody>
            <tr>
                <td>Cash</td>
                <td>${money(paymentTotals.Cash)}</td>
            </tr>

            <tr>
                <td>E-wallet</td>
                <td>${money(paymentTotals["E-wallet"])}</td>
            </tr>

            <tr>
                <td>Card</td>
                <td>${money(paymentTotals.Card)}</td>
            </tr>

            <tr class="total-row">
                <td>Total Payments</td>
                <td>${money(totalSales)}</td>
            </tr>
        </tbody>

    </table>

    <div class="signature-section">

        <div class="signature">Prepared By</div>
        <div class="signature">Checked By</div>
        <div class="signature">Approved By</div>

    </div>

    <div class="footer">
        CafÃƒÂ© Agapita | Transaction History Report<br>
        This document is generated electronically.
    </div>

    <script>
        window.onload = function () {
            setTimeout(function () {
                window.focus();
                window.print();
            }, 300);
        };

        window.onafterprint = function () {
            window.close();
        };
    <\/script>

</body>
</html>
            `;

            // OPEN PRINT WINDOW

            const printWindow = window.open(
                "",
                "_blank",
                "width=1100,height=800"
            );

            if (!printWindow) {
                alert("Please allow pop-ups to print the report.");
                return;
            }

            printWindow.document.open();
            printWindow.document.write(reportHTML);
            printWindow.document.close();

        });

    // =====================================
    // INITIAL DISPLAY
    // =====================================

    updatePage();

});

/* =========================================
   CASHIER DUTY - JAVASCRIPT
========================================= */

(function () {

    function initializeCashierDuty() {

        const page = document.getElementById("cashierDutyPage");

        if (!page || page.dataset.initialized === "true") return;

        page.dataset.initialized = "true";

        const tableBody = document.getElementById("cashierTableBody");
        const dateInput = document.getElementById("cashierDate");
        const emptyMessage = document.getElementById("cashierEmptyMessage");
        const exportButton = document.getElementById("cashierExportBtn");
        const printButton = document.getElementById("cashierPrintBtn");
        const periodButtons = page.querySelectorAll(".cashier-period-btn");

        let selectedPeriod = "all";

        // LIVE SHIFT DATA - loaded from /reports/cashier_duty (cashier_shifts + orders)
        let transactions = [];
        let dutySummary = null;

        async function loadTransactions() {
            const loader = window.adminAPI && window.adminAPI.loadCashierDuty
                ? window.adminAPI.loadCashierDuty
                : null;

            if (!loader) return;

            const selectedDate = dateInput.value || getDutyLocalDate(new Date());
            const range = getDutyRange(selectedDate);

            try {
                const data = await loader({
                    date_from: range.start,
                    date_to: range.end,
                    per_page: 100
                });

                const shifts = Array.isArray(data?.shifts) ? data.shifts : [];
                dutySummary = data?.summary || null;

                transactions = shifts.map(shift => ({
                    shiftId: shift.shift_id,
                    date: shift.shift_date || (shift.opened_at ? String(shift.opened_at).split(/[ T]/)[0] : ''),
                    openedAt: shift.opened_at_formatted || '',
                    closedAt: shift.closed_at_formatted || '',
                    isOpen: shift.shift_status === 'open',
                    cashier: (shift.cashier_name && String(shift.cashier_name).trim()) || shift.username || 'Unknown',
                    role: shift.role_name || '',
                    openingCash: Number(shift.opening_cash) || 0,
                    cashSales: Number(shift.cash_sales_calc) || 0,
                    nonCashSales: Number(shift.non_cash_sales_calc) || 0,
                    totalSales: Number(shift.total_sales) || 0,
                    expectedCash: Number(shift.expected_cash_calc ?? shift.expected_cash) || 0,
                    actualCash: Number(shift.actual_cash_calc ?? shift.actual_cash) || 0,
                    variance: Number(shift.variance_calc ?? shift.variance) || 0,
                    varianceLabel: shift.variance_label || '',
                    orders: Number(shift.order_count) || 0,
                    status: shift.shift_status || 'open'
                }));

                renderDutySummary();
            } catch (error) {
                console.error('Failed to load cashier duty:', error);
                transactions = [];
                dutySummary = null;
            }
        }

        function getDutyLocalDate(date) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
        }

        // Date range per selected period (ALL uses a wide lookback)
        function getDutyRange(selectedDate) {
            if (selectedPeriod === "daily") {
                return { start: selectedDate, end: selectedDate };
            }

            const base = new Date(selectedDate + "T00:00:00");

            if (selectedPeriod === "weekly") {
                const range = getWeekRange(selectedDate);
                return range;
            }

            if (selectedPeriod === "monthly") {
                const start = new Date(base.getFullYear(), base.getMonth(), 1);
                const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
                return { start: getDutyLocalDate(start), end: getDutyLocalDate(end) };
            }

            // all: wide lookback (2 years)
            const start = new Date(base.getFullYear() - 2, 0, 1);
            return { start: getDutyLocalDate(start), end: selectedDate };
        }

        // UPDATE TOP SUMMARY CARD (Today Cashier count)
        function renderDutySummary() {
            const el = document.getElementById("todayCashierCount");
            if (el && dutySummary && typeof dutySummary.today_cashiers !== "undefined") {
                el.textContent = dutySummary.today_cashiers;
            }
        }

        // Parse dates like "October 11, 2026" into YYYY-MM-DD
        function parseDutyDate(dateStr) {
            if (!dateStr) return '';
            const parsed = new Date(dateStr);
            if (isNaN(parsed.getTime())) return '';
            const year = parsed.getFullYear();
            const month = String(parsed.getMonth() + 1).padStart(2, "0");
            const day = String(parsed.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
        }

        // FORMAT DATE

        function formatDate(dateString) {
            const date = new Date(dateString + "T00:00:00");

            return date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
            });
        }

        function formatShortDate(dateString) {
            const date = new Date(dateString + "T00:00:00");

            return date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            }).toUpperCase();
        }

        function formatMoney(amount) {
            return "\u20B1" + Number(amount).toFixed(2);
        }

        // GET WEEK RANGE (MONDAY TO SUNDAY)

        function getWeekRange(dateString) {

            const date = new Date(dateString + "T00:00:00");

            const day = date.getDay();
            const difference = day === 0 ? -6 : 1 - day;

            const monday = new Date(date);
            monday.setDate(date.getDate() + difference);

            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);

            return {
                start: toDateString(monday),
                end: toDateString(sunday)
            };
        }

        function toDateString(date) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        }

        // FILTER TRANSACTIONS

        function getFilteredTransactions() {

            const selectedDate = dateInput.value;

            if (!selectedDate) {
                return [];
            }

            // Server already filtered by the period range (loadTransactions);
            // keep client-side safety filter + sorting here.
            return transactions.filter(() => true).sort((a, b) => {

                if (a.date !== b.date) {
                    return b.date.localeCompare(a.date);
                }

                return String(b.openedAt).localeCompare(String(a.openedAt));
            });
        }

        // DISPLAY TABLE

        function renderCashierTable() {

            const filteredTransactions = getFilteredTransactions();

            tableBody.innerHTML = "";

            if (filteredTransactions.length === 0) {

                emptyMessage.style.display = "block";

                return;
            }

            emptyMessage.style.display = "none";

            let currentDate = "";

            filteredTransactions.forEach(shift => {

                // DATE GROUP HEADING

                if (currentDate !== shift.date) {

                    currentDate = shift.date;

                    const headingRow = document.createElement("tr");

                    headingRow.className = "cashier-date-heading";

                    const headingCell = document.createElement("td");

                    headingCell.colSpan = 7;
                    headingCell.textContent = formatDate(shift.date);

                    headingRow.appendChild(headingCell);
                    tableBody.appendChild(headingRow);
                }

                // SHIFT DUTY ROW

                const row = document.createElement("tr");

                row.className = "cashier-data-row";

                const timeOut = shift.isOpen ? "Active" : formatTime(shift.closedAt);
                const varianceText = shift.isOpen
                    ? "—"
                    : (shift.varianceLabel === "Exact" ? "0.00 (Exact)" : `${formatMoney(Math.abs(shift.variance))} (${shift.varianceLabel})`);
                const roleText = shift.role ? `${shift.cashier} (${shift.role})` : shift.cashier;

                const values = [
                    formatShortDate(shift.date),
                    roleText,
                    formatTime(shift.openedAt),
                    timeOut,
                    formatMoney(shift.openingCash),
                    formatMoney(shift.cashSales),
                    formatMoney(shift.nonCashSales)
                ];

                values.forEach(value => {

                    const cell = document.createElement("td");

                    cell.textContent = value;

                    row.appendChild(cell);
                });

                tableBody.appendChild(row);

                // RECONCILIATION SUB-ROW (spans table; keeps 7-col layout)
                const detailRow = document.createElement("tr");

                detailRow.className = "cashier-data-row cashier-shift-detail";

                const detailCell = document.createElement("td");

                detailCell.colSpan = 7;
                detailCell.innerHTML =
                    `Total Sales: <strong>${formatMoney(shift.totalSales)}</strong>` +
                    ` &nbsp;•&nbsp; Orders: <strong>${shift.orders}</strong>` +
                    ` &nbsp;•&nbsp; Expected Cash: <strong>${formatMoney(shift.expectedCash)}</strong>` +
                    ` &nbsp;•&nbsp; Actual Cash: <strong>${formatMoney(shift.actualCash)}</strong>` +
                    ` &nbsp;•&nbsp; Variance: <strong>${varianceText}</strong>` +
                    ` &nbsp;•&nbsp; Status: <strong>${shift.isOpen ? "Open / On Duty" : "Closed"}</strong>`;

                detailRow.appendChild(detailCell);
                tableBody.appendChild(detailRow);
            });
        }

        // "2026-12-06 21:29:52" -> "9:29 PM"
        function formatTime(dateTimeStr) {
            if (!dateTimeStr) return "—";
            const timePart = String(dateTimeStr).split(/[ T]/)[1];
            if (!timePart) return "—";
            const parts = timePart.split(":").map(Number);
            if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return "—";
            const hours24 = parts[0];
            const minutes = String(parts[1]).padStart(2, "0");
            const ampm = hours24 >= 12 ? "PM" : "AM";
            const hours12 = hours24 % 12 || 12;
            return `${hours12}:${minutes} ${ampm}`;
        }

        // PERIOD BUTTONS

        periodButtons.forEach(button => {

            button.addEventListener("click", function () {

                selectedPeriod = this.dataset.period;

                periodButtons.forEach(btn => {
                    btn.classList.remove("active");
                });

                this.classList.add("active");

                // Period changes the queried date range -> fresh API load
                loadTransactions().then(() => renderCashierTable());
            });

        });

        // DATE PICKER

        dateInput.addEventListener("change", function () {

            // Date changes the queried range -> fresh API load
            loadTransactions().then(() => renderCashierTable());

        });

        // CSV EXPORT

        exportButton.addEventListener("click", function () {

            const records = getFilteredTransactions();

            if (records.length === 0) {
                alert("There are no transactions to export.");
                return;
            }

            const headers = [
                "Date",
                "Cashier",
                "Time In",
                "Time Out",
                "Opening Cash",
                "Cash Sales",
                "Non-Cash Sales",
                "Total Sales",
                "Expected Cash",
                "Actual Cash",
                "Variance",
                "Orders",
                "Status"
            ];

            const rows = records.map(shift => [
                formatDate(shift.date),
                shift.role ? `${shift.cashier} (${shift.role})` : shift.cashier,
                formatTime(shift.openedAt),
                shift.isOpen ? "Active" : formatTime(shift.closedAt),
                shift.openingCash.toFixed(2),
                shift.cashSales.toFixed(2),
                shift.nonCashSales.toFixed(2),
                shift.totalSales.toFixed(2),
                shift.expectedCash.toFixed(2),
                shift.actualCash.toFixed(2),
                shift.isOpen ? "" : (shift.varianceLabel === "Exact" ? "0.00 (Exact)" : `${shift.variance.toFixed(2)} (${shift.varianceLabel})`),
                shift.orders,
                shift.isOpen ? "Open" : "Closed"
            ]);

            function escapeCSV(value) {
                return '"' + String(value).replace(/"/g, '""') + '"';
            }

            const csvContent = [
                headers,
                ...rows
            ].map(row => row.map(escapeCSV).join(",")).join("\r\n");

            const blob = new Blob(
                ["\uFEFF" + csvContent],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = "Cashier_Duty_Report.csv";

            document.body.appendChild(link);

            link.click();

            link.remove();

            URL.revokeObjectURL(url);

        });

        // PRINT REPORT

        printButton.addEventListener("click", function () {

            const records = getFilteredTransactions();

            if (records.length === 0) {
                alert("There are no transactions to print.");
                return;
            }

            const totalSales = records.reduce(
                (sum, shift) => sum + Number(shift.totalSales || 0),
                0
            );

            const totalOrders = records.reduce(
                (sum, shift) => sum + Number(shift.orders || 0),
                0
            );

            const totalShifts = records.length;

            let periodLabel = selectedPeriod.toUpperCase();

            if (selectedPeriod === "daily") {
                periodLabel = "DAILY REPORT";
            } else if (selectedPeriod === "weekly") {
                periodLabel = "WEEKLY REPORT";
            } else if (selectedPeriod === "monthly") {
                periodLabel = "MONTHLY REPORT";
            } else {
                periodLabel = "ALL SHIFTS";
            }

            const transactionRows = records.map((shift, index) => {

                const varianceText = shift.isOpen
                    ? "—"
                    : (shift.varianceLabel === "Exact" ? "0.00 (Exact)" : `${formatMoney(Math.abs(shift.variance))} (${shift.varianceLabel})`);

                return `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${formatDate(shift.date)}</td>
                        <td>${shift.role ? `${shift.cashier} (${shift.role})` : shift.cashier}</td>
                        <td>${formatTime(shift.openedAt)}</td>
                        <td>${shift.isOpen ? "Active" : formatTime(shift.closedAt)}</td>
                        <td>${formatMoney(shift.openingCash)}</td>
                        <td>${formatMoney(shift.cashSales)}</td>
                        <td>${formatMoney(shift.nonCashSales)}</td>
                        <td>${formatMoney(shift.totalSales)}</td>
                        <td>${formatMoney(shift.expectedCash)}</td>
                        <td>${formatMoney(shift.actualCash)}</td>
                        <td>${varianceText}</td>
                        <td>${shift.orders}</td>
                    </tr>
                `;

            }).join("");

            const printWindow = window.open("", "_blank");

            if (!printWindow) {
                alert("Please allow pop-ups to print the report.");
                return;
            }

            printWindow.document.write(`

                <!DOCTYPE html>
                <html>
                <head>

                    <title>Cashier Duty Report</title>

                    <style>

                        body {
                            font-family: Arial, sans-serif;
                            color: #26352e;
                            padding: 25px;
                        }

                        .report-header {
                            text-align: center;
                            margin-bottom: 25px;
                        }

                        .report-header h2 {
                            margin-bottom: 5px;
                        }

                        .report-header p {
                            font-size: 12px;
                            margin: 4px;
                        }

                        .report-info {
                            margin: 20px 0;
                            font-size: 12px;
                        }

                        .summary {
                            display: flex;
                            gap: 30px;
                            margin-bottom: 20px;
                        }

                        .summary div {
                            border: 1px solid #ccc;
                            padding: 12px;
                            flex: 1;
                        }

                        .summary span {
                            display: block;
                            font-size: 11px;
                        }

                        .summary strong {
                            display: block;
                            margin-top: 7px;
                            font-size: 17px;
                        }

                        table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-top: 15px;
                        }

                        th {
                            background: #ded5cf;
                            color: #26352e;
                        }

                        th, td {
                            border: 1px solid #aaa;
                            padding: 8px 5px;
                            font-size: 10px;
                            text-align: center;
                        }

                        .total-row td {
                            font-weight: bold;
                        }

                        .signatures {
                            display: flex;
                            justify-content: space-between;
                            margin-top: 70px;
                            text-align: center;
                        }

                        .signature {
                            width: 25%;
                            border-top: 1px solid #333;
                            padding-top: 8px;
                            font-size: 11px;
                        }

                        .footer {
                            text-align: center;
                            margin-top: 35px;
                            font-size: 10px;
                        }

                        @media print {
                            body {
                                padding: 10px;
                            }

                            @page {
                                size: landscape;
                                margin: 12mm;
                            }
                        }

                    </style>

                </head>

                <body>

                    <div class="report-header">
                        <h2>CAFÃƒâ€° AGAPITA</h2>
                        <h3>CASHIER DUTY REPORT</h3>
                        <p>Official Transaction Summary</p>
                    </div>

                    <div class="report-info">
                        <strong>Report Type:</strong> ${periodLabel}<br>
                        <strong>Selected Date:</strong> ${formatDate(dateInput.value)}<br>
                        <strong>Generated:</strong> ${new Date().toLocaleString()}
                    </div>

                    <div class="summary">

                        <div>
                            <span>Total Shifts</span>
                            <strong>${totalShifts}</strong>
                        </div>

                        <div>
                            <span>Total Orders</span>
                            <strong>${totalOrders}</strong>
                        </div>

                        <div>
                            <span>Total Sales</span>
                            <strong>${formatMoney(totalSales)}</strong>
                        </div>

                    </div>

                    <h3>Shift Details</h3>

                    <table>

                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>Date</th>
                                <th>Cashier</th>
                                <th>Time In</th>
                                <th>Time Out</th>
                                <th>Opening Cash</th>
                                <th>Cash Sales</th>
                                <th>Non-Cash</th>
                                <th>Total Sales</th>
                                <th>Expected</th>
                                <th>Actual</th>
                                <th>Variance</th>
                                <th>Orders</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${transactionRows}
                        </tbody>

                        <tfoot>
                            <tr class="total-row">
                                <td colspan="8">TOTAL SALES</td>
                                <td>${formatMoney(totalSales)}</td>
                                <td colspan="4"></td>
                            </tr>
                        </tfoot>

                    </table>

                    <div class="signatures">
                        <div class="signature">Prepared By</div>
                        <div class="signature">Checked By</div>
                        <div class="signature">Approved By</div>
                    </div>

                    <div class="footer">
                        CafÃƒÂ© Agapita | Cashier Duty Report
                    </div>

                    <script>
                        window.onload = function () {
                            window.focus();
                            window.print();
                        };
                    <\/script>

                </body>
                </html>

            `);

            printWindow.document.close();

        });

        // INITIAL DISPLAY

        renderCashierTable();

        // FRESH LOAD on every navigation to Reports -> Cashier Duty
        document.addEventListener("admin:page-shown", function (event) {
            if (event.detail && event.detail.page === "cashier-duty") {
                loadTransactions().then(() => renderCashierTable());
            }
        });

    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeCashierDuty,
            { once: true }
        );
    } else {
        initializeCashierDuty();
        loadTransactions().then(() => renderCashierTable());
    }

})();


/* =================================
   DAILY INVENTORY JAVASCRIPT
   MySQL-backed hybrid report via api/daily-inventory
================================= */

(function () {

    function initializeDailyInventory() {

        const page = document.getElementById("dailyInventoryPage");

        if (!page || page.dataset.initialized === "true") return;

        page.dataset.initialized = "true";

        const tableBody = document.getElementById("dailyInventoryBody");
        const dateInput = document.getElementById("inventoryDate");
        const dateTitle = document.getElementById("inventoryDateTitle");
        const exportBtn = document.getElementById("exportInventory");
        const printBtn = document.getElementById("printInventory");
        const emptyMessage = document.getElementById("inventoryEmpty");

        const categories = [
            "Kitchen",
            "Beverage",
            "Cake & Pastry"
        ];

        let inventory = [];

        // DATE FUNCTIONS

        function getLocalDate() {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, "0");
            const day = String(now.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        }

        function formatDate(dateString) {
            if (!dateString) return "";

            return new Date(dateString + "T00:00:00")
                .toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                });
        }

        dateInput.value = getLocalDate();
        dateTitle.textContent = formatDate(dateInput.value);

        // Reload from MySQL whenever the date changes
        dateInput.addEventListener("change", function () {
            dateTitle.textContent = formatDate(this.value);
            loadInventory(this.value);
        });

        // LOAD DATA FROM API

        async function loadInventory(date) {

            if (!date) return;

            try {
                const response = await fetch(
                    "./api/daily-inventory?date=" + encodeURIComponent(date),
                    { credentials: "include", headers: { "Accept": "application/json" } }
                );

                const result = await response.json();

                if (result.ok) {
                    inventory = result.data || [];
                } else {
                    inventory = [];
                    showToast("Failed to load report: " + (result.error || "Unknown error"), true);
                }

            } catch (error) {
                inventory = [];
                showToast("Failed to load report: " + error.message, true);
            }

            renderInventory();
        }

        // INVENTORY CALCULATIONS

        function getEnding(item) {
            // Ending Inventory = Beginning Inv + Transfer In - Transfer Out - Rejects - Used Qty (Total Qty Sold)
            return Number(item.beginning_stock || 0)
                + Number(item.deliveries_in || 0) // Transfer In
                - Number(item.transfer_out || 0)  // Transfer Out
                - Number(item.rejects || 0)       // Rejects
                - Number(item.used_qty || 0);     // Total Qty Sold
        }

        function getDifference(item) {
            // DIFFERENCE = Ending Inventory - Final Count (Actual Count)
            // Handle null/unrecorded Final Count cleanly (never NaN, never 0-by-default)
            const ending = getEnding(item);
            const raw = item.actual_count ?? item.final_count;
            if (raw === null || raw === undefined || raw === "") return "";
            const actual = Number(raw);
            if (!Number.isFinite(actual)) return "";
            return ending - actual;
        }

        // Daily Inventory is strictly read-only: every cell is rendered as
        // plain text (no createInput / inline editing / action buttons).

        // RENDER INVENTORY TABLE

        function renderInventory() {

            tableBody.innerHTML = "";

            const hasRecords = inventory.length > 0;

            emptyMessage.style.display = hasRecords ? "none" : "block";

            categories.forEach(category => {

                const categoryItems = inventory.filter(
                    item => (item.category || "").toLowerCase() === category.toLowerCase()
                );

                if (categoryItems.length === 0) return;

                // CATEGORY ROW

                const categoryRow = document.createElement("tr");
                categoryRow.className = "inventory-category-row";

                const categoryCell = document.createElement("td");

                categoryCell.colSpan = 11;
                categoryCell.textContent = category;

                categoryRow.appendChild(categoryCell);
                tableBody.appendChild(categoryRow);

                categoryItems.forEach(item => {

                    const row = document.createElement("tr");
                    row.dataset.id = item.inventory_item_id;

                    // ITEM NAME (read-only, from MySQL)
                    let cell = document.createElement("td");
                    cell.textContent = escapeHTML(item.item_name || "");
                    row.appendChild(cell);

                    // BEGINNING INV (read-only, from MySQL)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.beginning_stock || 0);
                    row.appendChild(cell);

                    // TOTAL QTY SOLD (read-only - this is used_qty)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.used_qty || 0);
                    row.appendChild(cell);

                    // WASTE (read-only - waste_out)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.waste_out || 0);
                    row.appendChild(cell);

                    // TRANSFER IN (read-only - deliveries_in)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.deliveries_in || 0);
                    row.appendChild(cell);

                    // TRANSFER OUT (read-only - transfer_out if available, else 0)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.transfer_out || 0);
                    row.appendChild(cell);

                    // REJECTS (read-only - rejects)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.rejects || 0);
                    row.appendChild(cell);

                    // MIN STOCK (read-only - minimum)
                    cell = document.createElement("td");
                    cell.textContent = Number(item.minimum || 0);
                    row.appendChild(cell);

                    // ENDING INV (calculated, read-only)
                    cell = document.createElement("td");
                    cell.className = "inventory-calculated";
                    cell.dataset.calculated = "ending";
                    cell.textContent = getEnding(item);
                    row.appendChild(cell);

                    // FINAL COUNT (read-only - actual_count, not editable)
                    cell = document.createElement("td");
                    cell.className = "inventory-calculated";
                    cell.dataset.calculated = "actual_count";
                    // Show blank when actual_count is null (reset/uncounted state)
                    cell.textContent = (item.actual_count === null || item.actual_count === undefined || item.actual_count === '') ? '' : Number(item.actual_count);
                    row.appendChild(cell);

                    // DIFFERENCE (calculated = Ending Inventory - Final Count)
                    cell = document.createElement("td");
                    cell.className = "inventory-calculated";
                    cell.dataset.calculated = "difference";
                    cell.textContent = getDifference(item);
                    row.appendChild(cell);

                    tableBody.appendChild(row);
                });

            });
        }

        // Daily Inventory is strictly read-only: no Save Report, Sync, Add Item,
        // or inline editing. Data comes from the server (GET api/daily-inventory),
        // which auto-populates waste from the Waste Log and recalculates on load.

        // Daily Inventory read-only: the Add Item popup was removed.

        // EXPORT CSV

        exportBtn.addEventListener("click", function () {

            if (inventory.length === 0) {
                alert("No inventory records available to export.");
                return;
            }

            const headers = [
                "Category",
                "Item Name",
                "Beginning Inv",
                "Total Qty Sold",
                "Waste",
                "Transfer In",
                "Transfer Out",
                "Rejects",
                "Min Stock",
                "Ending Inv",
                "Final Count",
                "Difference"
            ];

            const rows = inventory.map(item => [
                item.category,
                item.item_name,
                Number(item.beginning_stock || 0),
                Number(item.used_qty || 0),
                Number(item.waste_out || 0),
                Number(item.deliveries_in || 0),
                Number(item.transfer_out || 0),
                Number(item.rejects || 0),
                Number(item.minimum || 0),
                getEnding(item),
                Number(item.actual_count || 0),
                getDifference(item)
            ]);

            function escapeCSV(value) {
                return '"' + String(value ?? "").replace(/"/g, '""') + '"';
            }

            const csv = [
                headers,
                ...rows
            ].map(row => row.map(escapeCSV).join(",")).join("\r\n");

            const blob = new Blob(
                ["﻿" + csv],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "Daily_Inventory_Report_" +
                (dateInput.value || getLocalDate()) + ".csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

        });

        // PRINT INVENTORY REPORT

        printBtn.addEventListener("click", function () {

            if (inventory.length === 0) {
                alert("No inventory records available to print.");
                return;
            }

            const printWindow = window.open("", "_blank");

            if (!printWindow) {
                alert("Please allow pop-ups to print the inventory report.");
                return;
            }

            const rows = categories.map(category => {

                const categoryItems = inventory.filter(
                    item => (item.category || "").toLowerCase() === category.toLowerCase()
                );

                if (categoryItems.length === 0) return "";

                const categoryHeading = `
                    <tr class="category">
                        <td colspan="11">${category}</td>
                    </tr>
                `;

                const itemRows = categoryItems.map(item => `
                    <tr>
                        <td>${escapeHTML(item.item_name)}</td>
                        <td>${Number(item.beginning_stock || 0)}</td>
                        <td>${Number(item.used_qty || 0)}</td>
                        <td>${Number(item.waste_out || 0)}</td>
                        <td>${Number(item.deliveries_in || 0)}</td>
                        <td>${Number(item.transfer_out || 0)}</td>
                        <td>${Number(item.rejects || 0)}</td>
                        <td>${Number(item.minimum || 0)}</td>
                        <td>${getEnding(item)}</td>
                        <td>${Number(item.actual_count || 0)}</td>
                        <td>${getDifference(item)}</td>
                    </tr>
                `).join("");

                return categoryHeading + itemRows;

            }).join("");

            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>Daily Inventory Report</title>

                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            color: #26352e;
                            padding: 20px;
                        }

                        h2, h3, p {
                            text-align: center;
                        }

                        h2 {
                            margin-bottom: 5px;
                        }

                        p {
                            font-size: 12px;
                        }

                        table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-top: 25px;
                        }

                        th {
                            background: #ded5cf;
                        }

                        th, td {
                            padding: 7px 4px;
                            border: 1px solid #aaa;
                            text-align: center;
                            font-size: 9px;
                        }

                        .category td {
                            background: #dcece1;
                            text-align: left;
                            font-weight: bold;
                        }

                        .footer {
                            margin-top: 40px;
                            font-size: 10px;
                        }

                        @page {
                            size: landscape;
                            margin: 10mm;
                        }
                    </style>
                </head>

                <body>

                    <h2>CAF&Eacute; AGAPITA</h2>
                    <h3>DAILY INVENTORY REPORT</h3>

                    <p>
                        Inventory Date: ${formatDate(dateInput.value)}
                    </p>

                    <p>
                        Generated: ${new Date().toLocaleString()}
                    </p>

                    <table>

                        <thead>
                            <tr>
                                <th>ITEM NAME</th>
                                <th>BEGINNING INV</th>
                                <th>TOTAL QTY SOLD</th>
                                <th>WASTE</th>
                                <th>TRANSFER IN</th>
                                <th>TRANSFER OUT</th>
                                <th>REJECTS</th>
                                <th>MIN STOCK</th>
                                <th>ENDING INV</th>
                                <th>FINAL COUNT</th>
                                <th>DIFFERENCE</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${rows}
                        </tbody>

                    </table>

                    <div class="footer">
                        <br><br>
                        Prepared By: ____________________
                        &nbsp;&nbsp;&nbsp;&nbsp;
                        Checked By: ____________________
                        &nbsp;&nbsp;&nbsp;&nbsp;
                        Approved By: ____________________
                    </div>

                    <script>
                        window.onload = function () {
                            window.focus();
                            window.print();
                        };
                    <\/script>

                </body>
                </html>
            `);

            printWindow.document.close();

        });

        // SAFE TEXT FOR PRINTING

        function escapeHTML(value) {
            return String(value ?? "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]);
        }

        // INITIAL DISPLAY (loads today's data from MySQL)

        loadInventory(dateInput.value);

        // RELOAD EVERY TIME THE TAB IS OPENED

        document.addEventListener("admin:page-shown", function (event) {
            if (event.detail && event.detail.page === "daily-inventory") {
                loadInventory(dateInput.value);
            }
        });

        // WASTE LOG SYNC: reload when a waste/breakage record is saved,
        // updated, or deleted so WASTE / ENDING INV / DIFFERENCE stay current
        // (server-side GET re-syncs waste_out from waste_records per date).

        document.addEventListener("admin:daily-inventory-refresh", function () {
            loadInventory(dateInput.value);
        });

    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeDailyInventory,
            { once: true }
        );
    } else {
        initializeDailyInventory();
    }

/* =================================
   SETTINGS PAGE INTERACTIONS
================================= */

(function () {

    function initSettings() {

        const page = document.getElementById("settingsPage");

        if (!page || page.dataset.ready === "true") return;

        page.dataset.ready = "true";

        // CLICKABLE SETTINGS MENU

        const menuButtons = page.querySelectorAll(".settings-menu-btn");
        const contents = page.querySelectorAll(".settings-tab-content");

        menuButtons.forEach(button => {

            button.addEventListener("click", function () {

                menuButtons.forEach(btn => btn.classList.remove("active"));
                contents.forEach(content => content.classList.remove("active"));

                this.classList.add("active");

                const tab = this.dataset.tab;
                const selectedContent = page.querySelector("#" + tab);

                if (selectedContent) {
                    selectedContent.classList.add("active");
                }

            });

        });

        // PROFILE PHOTO

        const photoInput = document.getElementById("settingsPhotoInput");
        const profileImage = document.getElementById("settingsProfileImage");
        const profileInitial = document.getElementById("settingsProfileInitial");

        function showProfilePhoto(photo) {

            // keep the top navbar profile avatar in sync
            if (typeof window.updateTopbarAvatar === "function") {
                window.updateTopbarAvatar(photo);
            }

            if (photo) {
                profileImage.src = photo;
                profileImage.style.display = "block";
                profileInitial.style.display = "none";
            } else {
                profileImage.removeAttribute("src");
                profileImage.style.display = "none";
                profileInitial.style.display = "block";
            }

        }

        const savedPhoto = localStorage.getItem("agapitaSettingsPhoto");

        if (savedPhoto) {
            showProfilePhoto(savedPhoto);
        }

        document.getElementById("settingsChangePhoto")
            .addEventListener("click", function () {
                photoInput.click();
            });

        photoInput.addEventListener("change", function () {

            const file = this.files[0];

            if (!file) return;

            if (!file.type.startsWith("image/")) {
                alert("Please select an image file.");
                this.value = "";
                return;
            }

            if (file.size > 2 * 1024 * 1024) {
                alert("Please select an image smaller than 2 MB.");
                this.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = function (event) {

                try {
                    localStorage.setItem(
                        "agapitaSettingsPhoto",
                        event.target.result
                    );

                    showProfilePhoto(event.target.result);

                } catch (error) {
                    alert("Unable to save this photo. Please choose a smaller image.");
                }

            };

            reader.readAsDataURL(file);

        });

        document.getElementById("settingsRemovePhoto")
            .addEventListener("click", function () {

                if (!confirm("Are you sure you want to remove your profile photo?")) {
                    return;
                }

                localStorage.removeItem("agapitaSettingsPhoto");

                photoInput.value = "";

                showProfilePhoto("");

                alert("Profile photo removed.");

            });

        // CHANGE PASSWORD - LIVE API (PUT /users/{id}/password)

        document.getElementById("settingsPasswordForm")
            .addEventListener("submit", async function (event) {

                event.preventDefault();

                const oldPass = document.getElementById("oldPassword").value;
                const newPass = document.getElementById("newPassword").value;
                const confirmPass = document.getElementById("confirmNewPassword").value;

                if (newPass.length < 8) {
                    showToast("Password must contain at least 8 characters.", true);
                    return;
                }

                if (newPass !== confirmPass) {
                    showToast("New passwords do not match.", true);
                    return;
                }

                const currentUserId = Number(sessionStorage.getItem("userId")) || null;

                if (!currentUserId) {
                    showToast("Session expired. Please log in again.", true);
                    return;
                }

                const submitBtn = this.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.disabled = true;

                const success = await window.adminAPI.changePassword(currentUserId, oldPass, newPass);

                if (submitBtn) submitBtn.disabled = false;

                if (success) {
                    this.reset();
                    showToast("Password updated successfully.");
                } else {
                    showToast("Failed to update password. Check your current password and try again.", true);
                }

            });

        // RESET USER PASSWORD - LIVE API (PUT /users/{id}/password, admin reset)

        // Populate the Select User dropdown from the API (falls back to the static list)
        (async function populateResetUsers() {
            const select = document.getElementById("resetUserSelect");
            if (!select) return;
            try {
                const result = await window.api.getUsers({ per_page: 100 });
                if (result && result.ok && Array.isArray(result.data?.users)) {
                    select.innerHTML = '<option value="">Select User</option>';
                    result.data.users.forEach(u => {
                        const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim()
                            || u.username || ('User #' + u.user_id);
                        const opt = document.createElement("option");
                        opt.value = String(u.user_id);
                        opt.textContent = `${name} (${u.role_name || 'User'})`;
                        select.appendChild(opt);
                    });
                }
            } catch (e) {
                console.warn("Failed to load users for reset dropdown:", e);
            }
        })();

        document.getElementById("settingsResetForm")
            .addEventListener("submit", async function (event) {

                event.preventDefault();

                const userId = Number(document.getElementById("resetUserSelect").value);
                const password = document.getElementById("resetNewPassword").value;

                if (!userId) {
                    showToast("Please select a user.", true);
                    return;
                }

                if (password.length < 8) {
                    showToast("Password must contain at least 8 characters.", true);
                    return;
                }

                // Admin reset path reuses the change-password endpoint; the admin
                // cannot know the user's current password, so the API allows admins
                // to set it. Send current password empty — the backend requires it,
                // so for admin resets we call saveUser with is_active preserved and
                // rely on PUT /users/{id} password support. If the API rejects it,
                // surface the error clearly.
                const submitBtn = this.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.disabled = true;

                const success = await window.adminAPI.resetUserPassword(userId, password);

                if (submitBtn) submitBtn.disabled = false;

                if (success) {
                    this.reset();
                    showToast("Password reset successfully.");
                } else {
                    showToast("Failed to reset password.", true);
                }

            });

        // NOTIFICATION SETTINGS

        const notificationIds = [
            "lowStockAlert",
            "inventoryAlert",
            "dailyReportAlert"
        ];

        const savedNotifications = JSON.parse(
            localStorage.getItem("agapitaNotificationSettings") || "null"
        );

        if (savedNotifications) {

            notificationIds.forEach(id => {

                if (typeof savedNotifications[id] === "boolean") {
                    document.getElementById(id).checked = savedNotifications[id];
                }

            });

        }

        document.getElementById("saveNotificationSettings")
            .addEventListener("click", function () {

                const preferences = {};

                notificationIds.forEach(id => {
                    preferences[id] = document.getElementById(id).checked;
                });

                localStorage.setItem(
                    "agapitaNotificationSettings",
                    JSON.stringify(preferences)
                );

                alert("Notification preferences saved.");

            });

        // USER MANAGEMENT - LIVE API (GET/POST/DELETE /users + #addUserModal)

        let users = [];

        async function loadUsersFromAPI() {
            try {
                const result = await window.api.getUsers({ per_page: 100 });
                if (result && result.ok && Array.isArray(result.data?.users)) {
                    users = result.data.users;
                    renderUsers();
                }
            } catch (e) {
                console.warn("Failed to load users:", e);
            }
        }

        function renderUsers() {

            const list = document.getElementById("settingsUserList");

            list.innerHTML = "";

            users.forEach((user, index) => {

                const row = document.createElement("div");

                row.style.cssText =
                    "display:flex;justify-content:space-between;align-items:center;padding:12px;border-bottom:1px solid #ddd;font-size:12px;";

                const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim()
                    || user.username || ('User #' + user.user_id);
                const label = `${displayName} — ${user.role_name || 'User'}${user.is_active ? '' : ' (inactive)'}`;

                const name = document.createElement("span");
                name.textContent = label;

                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "Remove";

                remove.addEventListener("click", async function () {

                    if (String(user.role_name || '').toLowerCase() === 'admin') {
                        showToast("The administrator account cannot be removed.", true);
                        return;
                    }

                    if (confirm(`Remove user "${displayName}"?`)) {
                        const success = await window.adminAPI.deleteUser(user.user_id);
                        if (success) {
                            showToast("User removed.");
                            await loadUsersFromAPI();
                        } else {
                            showToast("Failed to remove user.", true);
                        }
                    }

                });

                row.append(name, remove);
                list.appendChild(row);

            });

        }

        loadUsersFromAPI();

        // + Add User opens the real #addUserModal popup
        const addUserModal = document.getElementById("addUserModal");
        const addUserForm = document.getElementById("addUserForm");
        const addUserCancel = document.getElementById("addUserCancel");

        document.getElementById("settingsAddUser")
            .addEventListener("click", function () {

                if (!addUserModal || !addUserForm) return;

                // Reset to clean Add mode every time
                addUserForm.reset();
                addUserModal.classList.remove("hidden");

                const nameInput = document.getElementById("newUserName");
                if (nameInput) nameInput.focus();

            });

        if (addUserCancel && addUserModal) {
            addUserCancel.addEventListener("click", () => {
                addUserModal.classList.add("hidden");
                addUserForm.reset();
            });
            addUserModal.addEventListener("click", (e) => {
                if (e.target === addUserModal) {
                    addUserModal.classList.add("hidden");
                    addUserForm.reset();
                }
            });
        }

        if (addUserForm) {
            addUserForm.addEventListener("submit", async function (event) {

                event.preventDefault();

                const rawName = document.getElementById("newUserName").value.trim();
                const role = document.getElementById("newUserRole").value;

                if (!rawName || !role) {
                    showToast("Please enter a name and select a role.", true);
                    return;
                }

                // Build first/last from the single name input
                const parts = rawName.split(/\s+/);
                const firstName = parts[0] || rawName;
                const lastName = parts.slice(1).join(' ') || '-';

                // Derive a username + email; password is a temporary default the
                // admin can reset via the Reset User Password tab
                const baseUser = rawName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
                const username = baseUser.slice(0, 20) + String(Date.now()).slice(-4);
                const email = `${username}@cafeagapita.com`;
                const tempPassword = "Welcome123";

                // Map role name -> role_id from loaded roles ("Administrator" -> "Admin")
                const roleAliases = { 'administrator': 'admin', 'admin': 'admin', 'cashier': 'cashier', 'inventory staff': 'inventory staff' };
                const wantedRole = roleAliases[role.toLowerCase()] || role.toLowerCase();
                let roleId = 2;
                try {
                    const rolesResult = await window.api.getRoles();
                    if (rolesResult && rolesResult.ok && Array.isArray(rolesResult.data?.roles)) {
                        const match = rolesResult.data.roles.find(r =>
                            (r.role_name || '').toLowerCase() === wantedRole);
                        if (match) roleId = match.role_id;
                    }
                } catch (e) {
                    console.warn("Failed to load roles, defaulting to Cashier:", e);
                }

                const success = await window.adminAPI.saveUser({
                    first_name: firstName,
                    last_name: lastName,
                    email: email,
                    username: username,
                    password: tempPassword,
                    role_id: roleId
                });

                if (success) {
                    addUserModal.classList.add("hidden");
                    addUserForm.reset();
                    showToast(`User "${rawName}" added. Temporary password: Welcome123`);
                    await loadUsersFromAPI();
                } else {
                    showToast("Failed to add user. The email or username may already exist.", true);
                }

            });
        }

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSettings, { once: true });
    } else {
        initSettings();
    }

})();
})();

