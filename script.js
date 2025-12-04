// основной файл приложения
class App {
    constructor() {
        this.stateManager = appState;
        this.init();
    }

    init() {
        // подписывается на изменения состояния
        this.stateManager.subscribe((state) => this.render(state));
        // инициализирует обработчики событий
        this.initEventListeners();
        // восстанавливает тему
        document.documentElement.setAttribute('data-theme', this.stateManager.state.theme);
        console.log('Приложение инициализировано');
    }
    initEventListeners() {
        // переключение темы
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.stateManager.toggleTheme();
        });
        // загрузка всех данных параллельно
        document.getElementById('loadAllData').addEventListener('click', () => {
            this.loadAllData();
        });
        // гонка промисов
        document.getElementById('loadRace').addEventListener('click', () => {
            this.loadDataRace();
        });
        // обновление отзывов
        document.getElementById('refreshReviews').addEventListener('click', () => {
            this.loadReviews();
        });
        // загрузка изображений
        document.getElementById('loadImages').addEventListener('click', () => {
            this.loadImages();
        });
        // очистка галереи
        document.getElementById('clearGallery').addEventListener('click', () => {
            this.stateManager.clearImages();
        });
        // очистка ошибок
        document.getElementById('clearErrors').addEventListener('click', () => {
            this.stateManager.clearErrors();
        });
    }
    // загрузка всех данных параллельно с Promise.all
    async loadAllData() {
        this.stateManager.setLoading(true, 'Загрузка всех данных...');

        try {
            const [reviews, images] = await Promise.all([
                this.fetchReviews(3),
                this.fetchImages(6)
            ]);

            this.stateManager.setReviews(reviews);
            this.stateManager.setImages(images);
            this.stateManager.incrementLoadCount();

        } catch (error) {
            this.stateManager.addError({
                message: `Ошибка при загрузке всех данных: ${error.message}`,
                type: 'parallel_load'
            });
        } finally {
            this.stateManager.setLoading(false);
        }
    }
    // гонка промисов с Promise.race
    async loadDataRace() {
        this.stateManager.setLoading(true, 'Гонка данных...');

        try {
            // несколько промисов с разными таймаутами
            const fastPromise = this.fetchReviews(1).then(data => {
                return { type: 'fast_reviews', data };
            });

            const mediumPromise = new Promise((resolve) => {
                setTimeout(() => resolve({ type: 'timeout', data: 'Быстрый ответ' }), 500);
            });

            const slowPromise = this.fetchImages(2).then(data => {
                return { type: 'slow_images', data };
            });

            const winner = await Promise.race([fastPromise, mediumPromise, slowPromise]);
            
            console.log('Победитель гонки:', winner.type);
            
            if (winner.type === 'fast_reviews') {
                this.stateManager.setReviews(winner.data);
            } else if (winner.type === 'slow_images') {
                this.stateManager.setImages(winner.data);
            }

            this.stateManager.incrementLoadCount();

        } catch (error) {
            this.stateManager.addError({
                message: `Ошибка в гонке данных: ${error.message}`,
                type: 'race_error'
            });
        } finally {
            this.stateManager.setLoading(false);
        }
    }
    // загрузка отзывов
    async loadReviews(count = 3) {
        this.stateManager.setLoading(true, 'Загрузка отзывов...');

        try {
            const reviews = await this.fetchReviews(count);
            this.stateManager.setReviews(reviews);
            this.stateManager.incrementLoadCount();

        } catch (error) {
            this.stateManager.addError({
                message: `Ошибка загрузки отзывов: ${error.message}`,
                type: 'reviews_error'
            });
        } finally {
            this.stateManager.setLoading(false);
        }
    }
    // загрузка изображений
    async loadImages(count = 6) {
        this.stateManager.setLoading(true, 'Загрузка изображений...');

        try {
            const images = await this.fetchImages(count);
            this.stateManager.setImages(images);
            this.stateManager.incrementLoadCount();

        } catch (error) {
            this.stateManager.addError({
                message: `Ошибка загрузки изображений: ${error.message}`,
                type: 'images_error'
            });
        } finally {
            this.stateManager.setLoading(false);
        }
    }
    // API функции
    async fetchReviews(count = 3) {
        const reviews = [];
        
        for (let i = 0; i < count; i++) {
            try {
                const response = await fetch('https://api.quotable.io/random');
                if (!response.ok) throw new Error('Ошибка API');
                
                const data = await response.json();
                reviews.push({
                    text: data.content,
                    author: data.author,
                    tags: data.tags
                });
            } catch (error) {
                // если один отзыв не загрузился, используется fallback
                reviews.push({
                    text: "Этот отзыв не смог загрузиться. Попробуйте еще раз.",
                    author: "Система",
                    tags: ["error"]
                });
            }
        }
        
        return reviews;
    }
    async fetchImages(count = 6) {
        const images = [];
        const width = 300;
        const height = 200;
        
        for (let i = 0; i < count; i++) {
            try {
                // picsum.photos для случайных изображений
                const imageUrl = `https://picsum.photos/${width}/${height}?random=${i}`;
                // проверка, что изображение доступно
                await new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = resolve;
                    img.onerror = reject;
                    img.src = imageUrl;
                });

                images.push({
                    url: imageUrl,
                    title: `Изображение ${i + 1}`,
                    description: `Случайное изображение с Picsum Photos`
                });
            } catch (error) {
                // Fallback для недоступных изображений
                images.push({
                    url: `https://via.placeholder.com/${width}x${height}/dc3545/ffffff?text=Ошибка+загрузки`,
                    title: `Ошибка загрузки ${i + 1}`,
                    description: 'Не удалось загрузить изображение'
                });
            }
        }
        
        return images;
    }
    // рендеринг интерфейса на основе состояния
    render(state) {
        this.renderStatus(state);
        this.renderReviews(state);
        this.renderImages(state);
        this.renderErrors(state);
    }
    renderStatus(state) {
        const statusElement = document.getElementById('appStatus');
        const themeElement = document.getElementById('currentTheme');
        const loadCountElement = document.getElementById('loadCount');
        const errorCountElement = document.getElementById('errorCount');
        // статус
        statusElement.textContent = state.loading ? 
            `⏳ ${state.currentOperation || 'Загрузка...'}` : 
            '✅ Готово';

        statusElement.className = state.loading ? 'status-loading' : 'status-success';
        // информация о состоянии
        themeElement.textContent = state.theme;
        loadCountElement.textContent = state.loadCount;
        errorCountElement.textContent = state.errors.length;
    }
    renderReviews(state) {
        const reviewsContainer = document.getElementById('reviewsList');
        
        if (state.loading && state.currentOperation?.includes('отзыв')) {
            reviewsContainer.innerHTML = '<div class="loading">Загрузка отзывов...</div>';
            return;
        }

        if (state.reviews.length === 0) {
            reviewsContainer.innerHTML = '<div class="loading">Отзывы не загружены</div>';
            return;
        }

        reviewsContainer.innerHTML = state.reviews.map(review => `
            <div class="review-card fade-in">
                <p>"${review.text}"</p>
                <small>- ${review.author}</small>
                ${review.tags ? `<div>Теги: ${review.tags.join(', ')}</div>` : ''}
            </div>
        `).join('');
    }

    renderImages(state) {
        const imagesContainer = document.getElementById('imagesContainer');
        
        if (state.loading && state.currentOperation?.includes('изображен')) {
            imagesContainer.innerHTML = '<div class="loading">Загрузка изображений...</div>';
            return;
        }

        if (state.images.length === 0) {
            imagesContainer.innerHTML = '<div class="loading">Изображения не загружены</div>';
            return;
        }

        imagesContainer.innerHTML = state.images.map(image => `
            <div class="image-card fade-in">
                <img src="${image.url}" alt="${image.title}" loading="lazy">
                <div style="padding: 0.5rem;">
                    <strong>${image.title}</strong>
                    <p style="font-size: 0.8rem; margin-top: 0.25rem;">${image.description}</p>
                </div>
            </div>
        `).join('');
    }

    renderErrors(state) {
        const errorsSection = document.getElementById('errorsSection');
        const errorsList = document.getElementById('errorsList');

        if (state.errors.length === 0) {
            errorsSection.style.display = 'none';
            return;
        }

        errorsSection.style.display = 'block';
        errorsList.innerHTML = state.errors.map(error => `
            <div class="error-item">
                <strong>${new Date(error.timestamp).toLocaleTimeString()}</strong><br>
                ${error.message}
            </div>
        `).join('');
    }
}
// инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
// обработчик глобальных ошибок
window.addEventListener('error', (event) => {
    if (appState) {
        appState.addError({
            message: `Глобальная ошибка: ${event.message}`,
            type: 'global_error',
            filename: event.filename,
            lineno: event.lineno
        });
    }
});