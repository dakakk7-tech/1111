// Додо Помощник - Система авторизации и личный кабинет

class DodoHelper {
    constructor() {
        this.currentUser = null;
        this.db = {
            users: [],
            adminCode: 'admin123'
        };
        
        this.init();
    }
    
    init() {
        this.loadDB();
        this.checkAuth();
        this.bindEvents();
    }
    
    // Загрузка базы данных из LocalStorage
    loadDB() {
        const savedDB = localStorage.getItem('dodoHelperDB');
        if (savedDB) {
            this.db = JSON.parse(savedDB);
        }
    }
    
    // Сохранение базы данных
    saveDB() {
        localStorage.setItem('dodoHelperDB', JSON.stringify(this.db));
    }
    
    // Проверка авторизации
    checkAuth() {
        const currentUserId = localStorage.getItem('dodoHelperCurrentUser');
        if (currentUserId) {
            const user = this.db.users.find(u => u.id === currentUserId);
            if (user) {
                this.currentUser = user;
                this.showMainApp();
                return;
            }
        }
        this.showLoginPage();
    }
    
    // Показать страницу логина
    showLoginPage() {
        document.getElementById('loginPage').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
    }
    
    // Показать главное приложение
    showMainApp() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        
        this.updateHeader();
        this.updateDashboard();
        this.checkAdminRole();
    }
    
    // Проверка роли администратора
    checkAdminRole() {
        const isAdmin = this.currentUser.role === 'admin';
        document.documentElement.setAttribute('data-admin', isAdmin);
        
        // Показываем/скрываем кнопку админ-панели
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = isAdmin ? 'flex' : 'none';
        });
    }
    
    // Обновление шапки
    updateHeader() {
        document.getElementById('headerUserName').textContent = this.currentUser.name;
        document.getElementById('headerAvatar').textContent = this.getAvatar(this.currentUser.name);
        document.getElementById('welcomeName').textContent = this.currentUser.name.split(' ')[0];
    }
    
    // Обновление главной страницы
    updateDashboard() {
        const today = this.getTodayDate();
        const todayData = this.currentUser.days?.find(d => d.date === today);
        
        const batches = todayData?.batches || { size20: 0, size25: 0, size30: 0, size35: 0 };
        const total = batches.size20 + batches.size25 + batches.size30 + batches.size35;
        
        const earnings = this.calculateEarnings(batches);
        
        document.getElementById('todayBatches').textContent = total;
        document.getElementById('todayEarnings').textContent = `${this.formatNumber(earnings.net)} ₽`;
        document.getElementById('todayDate').textContent = this.formatDateShort(today);
    }
    
    // Привязка событий
    bindEvents() {
        // Авторизация
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                e.target.classList.add('active');
                const authType = e.target.dataset.auth;
                document.getElementById(`${authType}Form`).classList.add('active');
            });
        });
        
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });
        
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.register();
        });
        
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        // Навигация
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.currentTarget.dataset.page;
                this.navigateTo(page);
            });
        });
        
        // Замесы
        document.querySelectorAll('.batch-item').forEach(item => {
            const size = item.dataset.size;
            item.querySelector('.minus').addEventListener('click', () => this.changeBatch(size, -1));
            item.querySelector('.plus').addEventListener('click', () => this.changeBatch(size, 1));
        });
        
        document.getElementById('resetDay').addEventListener('click', () => this.resetDay());
        document.getElementById('saveDay').addEventListener('click', () => this.saveDay());
        
        // Фильтры истории
        document.querySelectorAll('#batches .filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                document.querySelectorAll('#batches .filter-tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                this.updateBatchesHistory(e.target.dataset.filter);
            });
        });
        
        // Профиль
        document.getElementById('saveGoals').addEventListener('click', () => this.saveGoals());
        document.getElementById('saveProfile').addEventListener('click', () => this.saveProfile());
        document.getElementById('exportMyData').addEventListener('click', () => this.exportMyData());
        document.getElementById('deleteAccount').addEventListener('click', () => this.deleteAccount());
        
        // Админ-панель
        document.getElementById('exportAllData').addEventListener('click', () => this.exportAllData());
        document.getElementById('clearAllData').addEventListener('click', () => this.clearAllData());
        document.getElementById('saveAdminCode').addEventListener('click', () => this.saveAdminCode());
        document.getElementById('closeUserModal').addEventListener('click', () => this.closeUserModal());
        
        // Быстрые кнопки
        document.getElementById('goToBatches').addEventListener('click', () => this.navigateTo('batches'));
        document.getElementById('goToHistory').addEventListener('click', () => this.navigateTo('batches'));
        document.getElementById('goToProfile').addEventListener('click', () => this.navigateTo('profile'));
        document.getElementById('goToAdmin').addEventListener('click', () => this.navigateTo('admin'));
    }
    
    // Авторизация
    login() {
        const username = document.getElementById('loginUsername').value.trim().toLowerCase();
        const password = document.getElementById('loginPassword').value;
        
        const user = this.db.users.find(u => 
            (u.username.toLowerCase() === username || u.email.toLowerCase() === username) &&
            u.password === password
        );
        
        if (user) {
            this.currentUser = user;
            localStorage.setItem('dodoHelperCurrentUser', user.id);
            this.showMainApp();
            this.showToast('Добро пожаловать, ' + user.name + '!', 'success');
            this.showToast('Неверный логин или пароль', 'error');
        }
    }
    
    // Регистрация
    register() {
        const name = document.getElementById('regName').value.trim();
        const username = document.getElementById('regUsername').value.trim().toLowerCase();
        const email = document.getElementById('regEmail').value.trim().toLowerCase();
        const password = document.getElementById('regPassword').value;
        const adminCode = document.getElementById('regAdminCode').value.trim();
        
        // Проверка на существующего пользователя
        if (this.db.users.find(u => u.username.toLowerCase() === username)) {
            this.showToast('Такой логин уже существует', 'error');
            return;
        }
        
        if (this.db.users.find(u => u.email.toLowerCase() === email)) {
            this.showToast('Email уже используется', 'error');
            return;
        }
        
        // Определение роли
        const role = adminCode === this.db.adminCode ? 'admin' : 'user';
        
        const newUser = {
            id: this.generateId(),
            name: name,
            username: document.getElementById('regUsername').value.trim(),
            email: email,
            password: password,
            role: role,
            createdAt: new Date().toISOString(),
            goals: {
                monthlyBatches: 300,
                monthlyEarnings: 50000
            },
            rates: {
                size20: 200,
                size25: 225,
                size30: 250,
                size35: 275
            },
            withTax: true,
            days: []
        };
        
        this.db.users.push(newUser);
        this.saveDB();
        
        this.showToast(role === 'admin' ? 'Добро пожаловать, Администратор!' : 'Регистрация успешна!', 'success');
        
        // Автоматический вход
        this.currentUser = newUser;
        localStorage.setItem('dodoHelperCurrentUser', newUser.id);
        this.showMainApp();
    }
    
    // Выход
    logout() {
        if (confirm('Вы уверены, что хотите выйти?')) {
            this.currentUser = null;
            localStorage.removeItem('dodoHelperCurrentUser');
            this.showLoginPage();
            this.showToast('Вы вышли из системы');
        }
    }
    
    // Переход между страницами
    navigateTo(page) {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === page);
        });
        
        document.querySelectorAll('.page').forEach(p => {
            p.classList.toggle('active', p.id === page);
        });
        
        // Обновление контента
        if (page === 'batches') {
            this.updateBatchesPage();
        } else if (page === 'profile') {
            this.updateProfilePage();
        } else if (page === 'admin') {
            this.updateAdminPage();
        }
    }
    
    // Обновление страницы замесов
    updateBatchesPage() {
        const today = this.getTodayDate();
        const todayData = this.currentUser.days?.find(d => d.date === today);
        const batches = todayData?.batches || { size20: 0, size25: 0, size30: 0, size35: 0 };
        
        [20, 25, 30, 35].forEach(size => {
            document.getElementById(`count-${size}`).textContent = batches[`size${size}`];
        });
        
        this.updateDailyStats(batches);
        this.updateBatchesHistory('today');
    }
    
    // Изменение замеса
    changeBatch(size, delta) {
        const today = this.getTodayDate();
        let todayData = this.currentUser.days?.find(d => d.date === today);
        
        if (!todayData) {
            todayData = {
                date: today,
                batches: { size20: 0, size25: 0, size30: 0, size35: 0 },
                earnings: { total: 0, tax: 0, net: 0 }
            };
            
            if (!this.currentUser.days) {
                this.currentUser.days = [];
            }
            this.currentUser.days.push(todayData);
        }
        
        todayData.batches[`size${size}`] = Math.max(0, todayData.batches[`size${size}`] + delta);
        document.getElementById(`count-${size}`).textContent = todayData.batches[`size${size}`];
        
        this.updateDailyStats(todayData.batches);
        this.saveCurrentUser();
    }
    
    // Обновление статистики дня
    updateDailyStats(batches) {
        const total = batches.size20 + batches.size25 + batches.size30 + batches.size35;
        
        document.getElementById('totalBatches').textContent = total;
        
        const distribution = [
            { size: 20, count: batches.size20 },
            { size: 25, count: batches.size25 },
            { size: 30, count: batches.size30 },
            { size: 35, count: batches.size35 }
        ];
        
        distribution.forEach(item => {
            const percent = total > 0 ? (item.count / total * 100) : 0;
            document.getElementById(`dist-${item.size}`).style.width = `${percent}%`;
            document.getElementById(`distCount-${item.size}`).textContent = item.count;
        });
        
        const earnings = this.calculateEarnings(batches);
        
        document.getElementById('earningsTotal').textContent = `${this.formatNumber(earnings.total)} ₽`;
        document.getElementById('earningsTax').textContent = `${this.formatNumber(earnings.tax)} ₽`;
        document.getElementById('earningsNet').textContent = `${this.formatNumber(earnings.net)} ₽`;
        
        document.getElementById('taxRow').style.display = this.currentUser.withTax ? 'flex' : 'none';
    }
    
    // Расчет заработка
    calculateEarnings(batches) {
        const rates = this.currentUser.rates;
        const withTax = this.currentUser.withTax;
        
        const total = 
            (batches.size20 * rates.size20) +
            (batches.size25 * rates.size25) +
            (batches.size30 * rates.size30) +
            (batches.size35 * rates.size35);
        
        if (withTax) {
            const tax = Math.round(total * 0.13);
            const net = total - tax;
            return { total, tax, net };
        }
        
        return { total, tax: 0, net: total };
    }
    
    // Сброс дня
    resetDay() {
        if (confirm('Сбросить все замесы за сегодня?')) {
            const today = this.getTodayDate();
            const todayIndex = this.currentUser.days?.findIndex(d => d.date === today);
            
            if (todayIndex !== undefined && todayIndex >= 0) {
                this.currentUser.days[todayIndex].batches = { size20: 0, size25: 0, size30: 0, size35: 0 };
            }
            
            this.updateBatchesPage();
            this.saveCurrentUser();
            this.showToast('Замесы сброшены');
        }
    }
    
    // Сохранение дня
    saveDay() {
        const today = this.getTodayDate();
        const todayData = this.currentUser.days?.find(d => d.date === today);
        
        const total = todayData?.batches ? 
            todayData.batches.size20 + todayData.batches.size25 + todayData.batches.size30 + todayData.batches.size35 : 0;
        
        if (total === 0) {
            this.showToast('Добавьте замесы', 'error');
            return;
        }
        
        if (todayData) {
            todayData.earnings = this.calculateEarnings(todayData.batches);
        }
        
        this.saveCurrentUser();
        this.updateDashboard();
        this.showToast('Сохранено!', 'success');
    }
    
    // Обновление истории замесов
    updateBatchesHistory(filter) {
        const now = new Date();
        let filteredDays = [];
        
        switch (filter) {
            case 'today':
                const today = this.getTodayDate();
                filteredDays = this.currentUser.days?.filter(d => d.date === today) || [];
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filteredDays = this.currentUser.days?.filter(d => new Date(d.date) >= weekAgo) || [];
                break;
            case 'month':
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                filteredDays = this.currentUser.days?.filter(d => new Date(d.date) >= monthAgo) || [];
                break;
        }
        
        const totalBatches = filteredDays.reduce((sum, day) => {
            return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
        }, 0);
        
        const totalEarnings = filteredDays.reduce((sum, day) => sum + (day.earnings?.net || 0), 0);
        
        document.getElementById('historyBatches').textContent = totalBatches;
        document.getElementById('historyEarnings').textContent = `${this.formatNumber(totalEarnings)} ₽`;
        
        const historyList = document.getElementById('batchesHistoryList');
        historyList.innerHTML = '';
        
        filteredDays.slice(0, 10).forEach(day => {
            const batches = day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
            const earnings = day.earnings?.net || 0;
            
            const item = document.createElement('div');
            item.className = 'history-item';
            item.innerHTML = `
                <div>
                    <div class="history-date">${this.formatDate(day.date)}</div>
                    <div class="history-batches">${batches} замесов</div>
                </div>
                <div class="history-earnings">${this.formatNumber(earnings)} ₽</div>
            `;
            historyList.appendChild(item);
        });
    }
    
    // Обновление страницы профиля
    updateProfilePage() {
        const user = this.currentUser;
        
        document.getElementById('profileAvatar').textContent = this.getAvatar(user.name);
        document.getElementById('profileName').textContent = user.name;
        document.getElementById('profileRole').textContent = user.role === 'admin' ? '👨‍💼 Администратор' : '👤 Пользователь';
        document.getElementById('profileDate').textContent = 'С нами с ' + this.formatDate(user.createdAt.split('T')[0]);
        
        // Статистика
        const totalDays = user.days?.length || 0;
        const totalBatches = user.days?.reduce((sum, day) => {
            return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
        }, 0) || 0;
        const totalEarnings = user.days?.reduce((sum, day) => sum + (day.earnings?.net || 0), 0) || 0;
        const average = totalDays > 0 ? totalEarnings / totalDays : 0;
        
        document.getElementById('profileTotalDays').textContent = totalDays;
        document.getElementById('profileTotalBatches').textContent = totalBatches;
        document.getElementById('profileTotalEarnings').textContent = `${this.formatNumber(totalEarnings)} ₽`;
        document.getElementById('profileAverage').textContent = `${this.formatNumber(Math.round(average))} ₽`;
        
        // Цели
        document.getElementById('monthlyBatchesGoal').value = user.goals?.monthlyBatches || 300;
        document.getElementById('monthlyEarningsGoal').value = user.goals?.monthlyEarnings || 50000;
        
        this.updateGoalsProgress();
        
        // Настройки
        document.getElementById('editName').value = user.name;
        document.getElementById('editEmail').value = user.email;
        document.getElementById('rate20').value = user.rates.size20;
        document.getElementById('rate25').value = user.rates.size25;
        document.getElementById('rate30').value = user.rates.size30;
        document.getElementById('rate35').value = user.rates.size35;
        document.getElementById('withTax').checked = user.withTax;
    }
    
    // Обновление прогресса целей
    updateGoalsProgress() {
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthDays = this.currentUser.days?.filter(d => new Date(d.date) >= monthStart) || [];
        
        const totalBatches = monthDays.reduce((sum, day) => {
            return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
        }, 0);
        
        const totalEarnings = monthDays.reduce((sum, day) => sum + (day.earnings?.net || 0), 0);
        
        const batchesGoal = this.currentUser.goals?.monthlyBatches || 300;
        const earningsGoal = this.currentUser.goals?.monthlyEarnings || 50000;
        
        const batchesPercent = Math.min(100, (totalBatches / batchesGoal) * 100);
        const earningsPercent = Math.min(100, (totalEarnings / earningsGoal) * 100);
        
        document.getElementById('monthlyBatchesCurrent').textContent = `${totalBatches}/${batchesGoal}`;
        document.getElementById('monthlyEarningsCurrent').textContent = `${this.formatNumber(totalEarnings)}/${this.formatNumber(earningsGoal)} ₽`;
        document.getElementById('batchesGoalBar').style.width = `${batchesPercent}%`;
        document.getElementById('earningsGoalBar').style.width = `${earningsPercent}%`;
    }
    
    // Сохранение целей
    saveGoals() {
        this.currentUser.goals = {
            monthlyBatches: parseInt(document.getElementById('monthlyBatchesGoal').value) || 300,
            monthlyEarnings: parseInt(document.getElementById('monthlyEarningsGoal').value) || 50000
        };
        this.saveCurrentUser();
        this.updateGoalsProgress();
        this.showToast('Цели сохранены', 'success');
    }
    
    // Сохранение профиля
    saveProfile() {
        this.currentUser.name = document.getElementById('editName').value.trim();
        this.currentUser.email = document.getElementById('editEmail').value.trim();
        this.currentUser.rates = {
            size20: parseInt(document.getElementById('rate20').value) || 200,
            size25: parseInt(document.getElementById('rate25').value) || 225,
            size30: parseInt(document.getElementById('rate30').value) || 250,
            size35: parseInt(document.getElementById('rate35').value) || 275
        };
        this.currentUser.withTax = document.getElementById('withTax').checked;
        
        this.saveCurrentUser();
        this.updateHeader();
        this.showToast('Профиль сохранен', 'success');
    }
    
    // Экспорт моих данных
    exportMyData() {
        const data = JSON.stringify(this.currentUser, null, 2);
        this.downloadFile(data, `dodo-helper-${this.currentUser.username}.json`, 'application/json');
        this.showToast('Данные экспортированы', 'success');
    }
    
    // Удаление аккаунта
    deleteAccount() {
        if (confirm('Вы уверены, что хотите удалить аккаунт? Это действие нельзя отменить.')) {
            const userId = this.currentUser.id;
            this.db.users = this.db.users.filter(u => u.id !== userId);
            this.saveDB();
            this.logout();
            this.showToast('Аккаунт удален');
        }
    }
    
    // Обновление админ-панели
    updateAdminPage() {
        const users = this.db.users;
        
        document.getElementById('adminTotalUsers').textContent = users.length;
        
        const allDays = users.reduce((acc, user) => [...acc, ...(user.days || [])], []);
        const totalDays = allDays.length;
        const totalBatches = allDays.reduce((sum, day) => {
            return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
        }, 0);
        const totalEarnings = allDays.reduce((sum, day) => sum + (day.earnings?.net || 0), 0);
        
        document.getElementById('adminTotalDays').textContent = totalDays;
        document.getElementById('adminTotalBatches').textContent = totalBatches;
        document.getElementById('adminTotalEarnings').textContent = `${this.formatNumber(totalEarnings)} ₽`;
        
        // Список пользователей
        const usersList = document.getElementById('usersList');
        usersList.innerHTML = '';
        
        users.forEach(user => {
            const userDays = user.days?.length || 0;
            const userBatches = user.days?.reduce((sum, day) => {
                return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
            }, 0) || 0;
            const userEarnings = user.days?.reduce((sum, day) => sum + (day.earnings?.net || 0), 0) || 0;
            
            const item = document.createElement('div');
            item.className = 'user-item';
            item.innerHTML = `
                <div class="user-info">
                    <span class="user-avatar">${this.getAvatar(user.name)}</span>
                    <div>
                        <div class="user-name">${user.name}</div>
                        <div class="user-role">${user.role === 'admin' ? '👨‍💼 Админ' : '👤 Пользователь'}</div>
                    </div>
                </div>
                <div>
                    <div class="user-earnings">${this.formatNumber(userEarnings)} ₽</div>
                    <small style="color: var(--text-secondary)">${userDays} дней, ${userBatches} замесов</small>
                </div>
            `;
            
            item.addEventListener('click', () => this.showUserModal(user));
            usersList.appendChild(item);
        });
        
        document.getElementById('adminCode').value = this.db.adminCode || '';
    }
    
    // Показать модальное окно пользователя
    showUserModal(user) {
        const userDays = user.days?.length || 0;
        const userBatches = user.days?.reduce((sum, day) => {
            return sum + day.batches.size20 + day.batches.size25 + day.batches.size30 + day.batches.size35;
        }, 0) || 0;
        const userEarnings = user.days?.reduce((sum, day) => sum + (day.earnings?.net || 0), 0) || 0;
        const userAverage = userDays > 0 ? userEarnings / userDays : 0;
        
        const modalBody = document.getElementById('userModalBody');
        modalBody.innerHTML = `
            <div class="modal-info">
                <span class="modal-info-label">Имя:</span>
                <span class="modal-info-value">${user.name}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Логин:</span>
                <span class="modal-info-value">${user.username}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Email:</span>
                <span class="modal-info-value">${user.email}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Роль:</span>
                <span class="modal-info-value">${user.role === 'admin' ? '👨‍💼 Администратор' : '👤 Пользователь'}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Дата регистрации:</span>
                <span class="modal-info-value">${this.formatDate(user.createdAt.split('T')[0])}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Рабочих дней:</span>
                <span class="modal-info-value">${userDays}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Всего замесов:</span>
                <span class="modal-info-value">${userBatches}</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Заработано:</span>
                <span class="modal-info-value">${this.formatNumber(userEarnings)} ₽</span>
            </div>
            <div class="modal-info">
                <span class="modal-info-label">Среднее в день:</span>
                <span class="modal-info-value">${this.formatNumber(Math.round(userAverage))} ₽</span>
            </div>
        `;
        
        document.getElementById('userModal').classList.add('active');
    }
    
    closeUserModal() {
        document.getElementById('userModal').classList.remove('active');
    }
    
    // Экспорт всех данных
    exportAllData() {
        const data = JSON.stringify(this.db, null, 2);
        this.downloadFile(data, 'dodo-helper-all-data.json', 'application/json');
        this.showToast('Все данные экспортированы', 'success');
    }
    
    // Очистка всех данных
    clearAllData() {
        if (confirm('Вы уверены, что хотите удалить ВСЕ данные? Это действие нельзя отменить.')) {
            if (this.currentUser.role !== 'admin') {
                this.showToast('Только администратор может выполнить это действие', 'error');
                return;
            }
            
            this.db.users = [this.currentUser];
            this.db.users[0].days = [];
            this.saveDB();
            this.updateAdminPage();
            this.showToast('Все данные очищены');
        }
    }
    
    // Сохранение кода администратора
    saveAdminCode() {
        const newCode = document.getElementById('adminCode').value.trim();
        if (newCode.length < 4) {
            this.showToast('Код должен быть не менее 4 символов', 'error');
            return;
        }
        
        this.db.adminCode = newCode;
        this.saveDB();
        this.showToast('Код администратора изменен', 'success');
    }
    
    // Сохранение текущего пользователя
    saveCurrentUser() {
        const userIndex = this.db.users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex >= 0) {
            this.db.users[userIndex] = this.currentUser;
            this.saveDB();
        }
    }
    
    // Утилиты
    getTodayDate() {
        return new Date().toISOString().split('T')[0];
    }
    
    formatDate(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    
    formatDateShort(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    }
    
    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    getAvatar(name) {
        const avatars = ['👨', '👩', '🧑', '👨‍🍳', '👩‍🍳', '🧑‍🍳', '😎', '🙂', '😊'];
        const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % avatars.length;
        return avatars[index];
    }
    
    downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }
    
    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show ' + type;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    window.dodoApp = new DodoHelper();
});