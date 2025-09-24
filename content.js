class KinopoiskMirrorExtension {
    constructor() {
        this.mirrors = [];
        this.currentFilmId = null;
        this.popup = null;
        this.init();
    }

    async init() {
        // Получаем настройки зеркал из хранилища
        await this.loadMirrors();
        
        // Определяем ID фильма из URL
        this.extractFilmId();
        
        if (this.currentFilmId && this.mirrors.length > 0) {
            this.createPopup();
            this.showPopup();
        }
    }

    async loadMirrors() {
        try {
            const result = await chrome.storage.sync.get(['kinopoiskMirrors']);
            this.mirrors = result.kinopoiskMirrors || [
                'kinopoisk.vip',
                'kinopoisk.film',
                'kinopoisk.one',
                'kinopoisk.cfd'
            ]; // Зеркала по умолчанию
        } catch (error) {
            console.error('Ошибка загрузки зеркал:', error);
            this.mirrors = ['kinopoisk.vip']; // Запасное зеркало
        }
    }

    extractFilmId() {
        const url = window.location.href;
        const match = url.match(/\/film\/(\d+)\//);
        if (match) {
            this.currentFilmId = match[1];
        }
    }

    createPopup() {
        // Удаляем существующий попап если есть
        if (this.popup) {
            this.popup.remove();
        }

        this.popup = document.createElement('div');
        this.popup.id = 'kinopoisk-mirror-popup';
        
        const header = document.createElement('div');
        header.className = 'popup-header';
        header.innerHTML = `
            <span>🎬 Kinopoisker</span>
            <button class="close-btn" id="close-popup">×</button>
        `;

        const content = document.createElement('div');
        content.className = 'popup-content';
        
        const mirrorList = document.createElement('div');
        mirrorList.className = 'mirror-list';
        
        this.mirrors.forEach(domain => {
            const mirrorItem = document.createElement('div');
            mirrorItem.className = 'mirror-item';
            
            const link = document.createElement('a');
            link.href = `https://www.${domain}/film/${this.currentFilmId}/`;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = domain;
            link.className = 'mirror-link';
            
            const goBtn = document.createElement('button');
            goBtn.className = 'go-btn';
            goBtn.textContent = 'Перейти';
            goBtn.title = 'Открыть зеркало в новой вкладке';
            
            goBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.open(link.href, '_blank', 'noopener,noreferrer');
            });
            
            mirrorItem.appendChild(link);
            mirrorItem.appendChild(goBtn);
            mirrorList.appendChild(mirrorItem);
        });
        
        content.appendChild(mirrorList);
        this.popup.appendChild(header);
        this.popup.appendChild(content);
        
        // Добавляем футер с ссылкой
        const footer = document.createElement('div');
        footer.className = 'popup-footer';
        footer.innerHTML = `
            <a href="https://github.com/vadenko" target="_blank" class="author-link">by Vadenko</a>
        `;
        this.popup.appendChild(footer);
        
        // Добавляем обработчик закрытия после добавления элемента в DOM
        document.body.appendChild(this.popup);
        
        const closeBtn = document.getElementById('close-popup');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hidePopup();
            });
        }
    }

    showPopup() {
        if (this.popup) {
            this.popup.style.display = 'block';
            // Анимация появления
            setTimeout(() => {
                this.popup.classList.add('show');
            }, 10);
        }
    }

    hidePopup() {
        if (this.popup) {
            this.popup.classList.remove('show');
            setTimeout(() => {
                if (this.popup) {
                    this.popup.style.display = 'none';
                }
            }, 300);
        }
    }
}

// Инициализация расширения после загрузки страницы
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new KinopoiskMirrorExtension();
    });
} else {
    new KinopoiskMirrorExtension();
}

// Слушаем сообщения от popup для обновления зеркал
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateMirrors') {
        location.reload(); // Перезагружаем страницу для применения новых настроек
    }
});
