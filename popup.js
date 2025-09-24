class PopupManager {
    constructor() {
        this.mirrors = [];
        this.defaultMirrors = [
            'kinopoisk.vip',
            'kinopoisk.film',
            'kinopoisk.one',
            'kinopoisk.cfd'
        ];
        this.init();
    }

    async init() {
        await this.loadMirrors();
        this.renderMirrors();
        this.bindEvents();
    }

    async loadMirrors() {
        try {
            const result = await chrome.storage.sync.get(['kinopoiskMirrors']);
            this.mirrors = result.kinopoiskMirrors || [...this.defaultMirrors];
        } catch (error) {
            console.error('Ошибка загрузки зеркал:', error);
            this.mirrors = [...this.defaultMirrors];
        }
    }

    async saveMirrors() {
        try {
            await chrome.storage.sync.set({ kinopoiskMirrors: this.mirrors });
            return true;
        } catch (error) {
            console.error('Ошибка сохранения зеркал:', error);
            return false;
        }
    }

    renderMirrors() {
        const mirrorsList = document.getElementById('mirrorsList');
        mirrorsList.innerHTML = '';

        this.mirrors.forEach((mirror, index) => {
            const mirrorItem = document.createElement('div');
            mirrorItem.className = 'mirror-item';
            mirrorItem.innerHTML = `
                <input 
                    type="text" 
                    class="mirror-input" 
                    value="${mirror}" 
                    placeholder="Введите домен зеркала"
                    data-index="${index}"
                >
                <button class="remove-btn" data-index="${index}">×</button>
            `;
            mirrorsList.appendChild(mirrorItem);
        });

        // Если нет зеркал, добавляем пустое поле
        if (this.mirrors.length === 0) {
            this.addMirrorField();
        }
    }

    addMirrorField(value = '') {
        const mirrorsList = document.getElementById('mirrorsList');
        const index = this.mirrors.length;
        
        const mirrorItem = document.createElement('div');
        mirrorItem.className = 'mirror-item';
        mirrorItem.innerHTML = `
            <input 
                type="text" 
                class="mirror-input" 
                value="${value}" 
                placeholder="Введите домен зеркала"
                data-index="${index}"
            >
            <button class="remove-btn" data-index="${index}">×</button>
        `;
        mirrorsList.appendChild(mirrorItem);

        // Фокус на новое поле
        const input = mirrorItem.querySelector('.mirror-input');
        input.focus();
        input.select();
    }

    removeMirrorField(index) {
        this.mirrors.splice(index, 1);
        this.renderMirrors();
    }

    updateMirror(index, value) {
        if (index < this.mirrors.length) {
            this.mirrors[index] = value.trim();
        } else {
            // Добавляем новое зеркало если индекс больше текущего размера массива
            this.mirrors.push(value.trim());
        }
    }

    validateMirrors() {
        const validMirrors = [];
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

        for (const mirror of this.mirrors) {
            const trimmed = mirror.trim();
            if (trimmed && domainRegex.test(trimmed)) {
                validMirrors.push(trimmed);
            }
        }

        return validMirrors;
    }

    showStatus(message, type = 'success') {
        const status = document.getElementById('status');
        status.textContent = message;
        status.className = `status ${type} show`;

        setTimeout(() => {
            status.classList.remove('show');
        }, 3000);
    }

    async handleSave() {
        // Собираем значения из всех полей ввода
        const inputs = document.querySelectorAll('.mirror-input');
        this.mirrors = Array.from(inputs).map(input => input.value);

        // Валидируем зеркала
        const validMirrors = this.validateMirrors();
        
        if (validMirrors.length === 0) {
            this.showStatus('Добавьте хотя бы одно корректное зеркало', 'error');
            return;
        }

        // Сохраняем валидные зеркала
        this.mirrors = validMirrors;
        const saved = await this.saveMirrors();

        if (saved) {
            this.showStatus(`Сохранено ${validMirrors.length} зеркал`, 'success');
            
            // Уведомляем content script об обновлении
            try {
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                if (tab && tab.url.includes('kinopoisk.ru')) {
                    chrome.tabs.sendMessage(tab.id, { action: 'updateMirrors' });
                }
            } catch (error) {
                console.log('Не удалось уведомить content script:', error);
            }
        } else {
            this.showStatus('Ошибка сохранения', 'error');
        }
    }

    async handleReset() {
        this.mirrors = [...this.defaultMirrors];
        const saved = await this.saveMirrors();

        if (saved) {
            this.renderMirrors();
            this.showStatus('Настройки сброшены', 'success');
            
            // Уведомляем content script об обновлении
            try {
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                if (tab && tab.url.includes('kinopoisk.ru')) {
                    chrome.tabs.sendMessage(tab.id, { action: 'updateMirrors' });
                }
            } catch (error) {
                console.log('Не удалось уведомить content script:', error);
            }
        } else {
            this.showStatus('Ошибка сброса настроек', 'error');
        }
    }

    bindEvents() {
        // Кнопка добавления зеркала
        document.getElementById('addMirror').addEventListener('click', () => {
            this.addMirrorField();
        });

        // Кнопка сохранения
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.handleSave();
        });

        // Кнопка сброса
        document.getElementById('resetBtn').addEventListener('click', () => {
            if (confirm('Вы уверены, что хотите сбросить настройки?')) {
                this.handleReset();
            }
        });

        // Делегирование событий для динамически созданных элементов
        document.getElementById('mirrorsList').addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-btn')) {
                const index = parseInt(e.target.dataset.index);
                this.removeMirrorField(index);
            }
        });

        // Обработка ввода в поля
        document.getElementById('mirrorsList').addEventListener('input', (e) => {
            if (e.target.classList.contains('mirror-input')) {
                const index = parseInt(e.target.dataset.index);
                const value = e.target.value;
                this.updateMirror(index, value);
            }
        });

        // Обработка нажатия Enter в полях ввода
        document.getElementById('mirrorsList').addEventListener('keydown', (e) => {
            if (e.target.classList.contains('mirror-input') && e.key === 'Enter') {
                e.preventDefault();
                const index = parseInt(e.target.dataset.index);
                
                // Если это последнее поле, добавляем новое
                if (index === this.mirrors.length - 1) {
                    this.addMirrorField();
                }
            }
        });
    }
}

// Инициализация popup при загрузке
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});
